import { eventCancelledEmail, eventMovedEmail } from "@/emails/eventChange";
import { loadEmailFooter } from "@/emails/footer";
import type { Event } from "@/payload-types";
import { EVENTS_PAGE_SLUG } from "@/utilities/eventPaths";
import { eventOwnPlace } from "@/utilities/eventPlace";
import { eventCancelUrl, eventPageUrl } from "@/utilities/eventRegistration";
import { getServerSideURL } from "@/utilities/getURL";
import { languageOf } from "@/utilities/messages";
import type {
    CollectionAfterChangeHook,
    CollectionBeforeChangeHook,
    Payload,
} from "payload";
import { liveEventStateBefore } from "./revalidateEventTimelinePages";

/** Resend allows only a few requests per second. */
const PAUSE_MS = 600;
const MAX_ATTEMPTS = 3;
const COMMIT_CHECKS = 20;

type EventChange =
    | { type: "cancelled"; startsAt: string }
    | { type: "moved"; previousStartsAt: string };

type EventState = Pick<Event, "eventStatus" | "startsAt">;

const wait = (ms: number) =>
    new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
    });

const isSameTime = (a: string, b: string) =>
    new Date(a).getTime() === new Date(b).getTime();

/** What participants need to hear about, comparing the event as it was live with the new one. */
const eventChange = (before: EventState, after: Event): EventChange | null => {
    if (new Date(after.startsAt).getTime() <= Date.now()) return null;

    if (after.eventStatus === "cancelled") {
        return before.eventStatus === "cancelled"
            ? null
            : { type: "cancelled", startsAt: before.startsAt };
    }

    if (after.eventStatus !== "rescheduled") return null;

    if (!isSameTime(before.startsAt, after.startsAt)) {
        return { type: "moved", previousStartsAt: before.startsAt };
    }

    // The date was changed in an earlier save, and the event is only now marked as moved.
    return before.eventStatus !== "rescheduled" &&
        after.previousStartsAt &&
        !isSameTime(after.previousStartsAt, after.startsAt)
        ? { type: "moved", previousStartsAt: after.previousStartsAt }
        : null;
};

/** The hook runs before the change is committed: wait until it is, so a failed save sends nothing. */
const isCommitted = async (payload: Payload, event: Event) => {
    for (let check = 0; check < COMMIT_CHECKS; check++) {
        const live = await payload.findByID({
            collection: "events",
            id: event.id,
            depth: 0,
            joins: false,
            disableErrors: true,
            select: { eventStatus: true, startsAt: true },
            overrideAccess: true,
        });

        if (
            live &&
            live.eventStatus === event.eventStatus &&
            isSameTime(live.startsAt, event.startsAt)
        ) {
            return true;
        }

        await wait(250);
    }

    return false;
};

const sendWithRetry = async (
    payload: Payload,
    registrationId: number,
    email: { to: string; subject: string; html: string },
) => {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            await payload.sendEmail(email);
            return true;
        } catch (error) {
            if (attempt === MAX_ATTEMPTS) {
                payload.logger.error({
                    err: error instanceof Error ? error.name : "email",
                    msg: `Could not send event change email for registration ${registrationId}`,
                });
            } else {
                await wait(attempt * 2000);
            }
        }
    }

    return false;
};

const sendEventChange = async (
    payload: Payload,
    event: Event,
    change: EventChange,
) => {
    if (!(await isCommitted(payload, event))) {
        payload.logger.warn(
            `Event ${event.id} ${change.type}: no emails sent, the change is not live`,
        );
        return;
    }

    const { docs: registrations } = await payload.find({
        collection: "event-registrations",
        where: {
            and: [
                { event: { equals: event.id } },
                { status: { equals: "registered" } },
                { anonymizedAt: { exists: false } },
            ],
        },
        depth: 1,
        select: { user: true, guestEmail: true, guestFirstName: true },
        // The default for a populated user leaves out the email address.
        populate: { users: { email: true, firstName: true, language: true } },
        pagination: false,
        overrideAccess: true,
    });
    const footer = await loadEmailFooter(payload);
    let sent = 0;

    for (const { id, user, guestEmail, guestFirstName } of registrations) {
        const member = typeof user === "object" ? user : null;
        const to = member?.email ?? guestEmail;

        if (!to) continue;

        const shared = {
            language: languageOf(member),
            firstName: member ? member.firstName : guestFirstName,
            eventTitle: event.title,
            footer,
        };
        const email =
            change.type === "cancelled"
                ? eventCancelledEmail({
                      ...shared,
                      startsAt: change.startsAt,
                      eventsUrl: `${getServerSideURL()}/${EVENTS_PAGE_SLUG}`,
                  })
                : eventMovedEmail({
                      ...shared,
                      startsAt: event.startsAt,
                      endsAt: event.endsAt,
                      previousStartsAt: change.previousStartsAt,
                      location: eventOwnPlace(event),
                      eventUrl: eventPageUrl(event),
                      cancelUrl: eventCancelUrl(id),
                  });

        if (await sendWithRetry(payload, id, { to, ...email })) sent++;

        await wait(PAUSE_MS);
    }

    payload.logger.info(
        `Event ${event.id} ${change.type}: emailed ${sent} of ${registrations.length} participants`,
    );
};

/** Remembers the original date when an event is moved and nobody filled it in. */
export const keepPreviousStartDate: CollectionBeforeChangeHook<Event> = ({
    data,
    originalDoc,
    req,
}) => {
    const before = originalDoc && liveEventStateBefore(req, originalDoc.id);

    if (
        before?.startsAt &&
        data.startsAt &&
        data.eventStatus === "rescheduled" &&
        !data.previousStartsAt &&
        !isSameTime(before.startsAt, data.startsAt)
    ) {
        data.previousStartsAt = before.startsAt;
    }

    return data;
};

/**
 * Emails everyone who is registered when a published event is cancelled or moved. It runs in the
 * background on the long-running Node server, so saving doesn't wait for all the emails; emails
 * that are still waiting are lost if the server stops.
 */
export const notifyParticipants: CollectionAfterChangeHook<Event> = ({
    doc,
    req,
}) => {
    if (req.context.disableRevalidate || doc._status !== "published") {
        return doc;
    }

    const before = liveEventStateBefore(req, doc.id);
    const change =
        before?.startsAt &&
        eventChange(
            { eventStatus: before.eventStatus, startsAt: before.startsAt },
            doc,
        );

    if (change) {
        const { payload } = req;

        void sendEventChange(payload, doc, change).catch((err: unknown) => {
            payload.logger.error({
                err,
                msg: `Could not email the participants of event ${doc.id}`,
            });
        });
    }

    return doc;
};

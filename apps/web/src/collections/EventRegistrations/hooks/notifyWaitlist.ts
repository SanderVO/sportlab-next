import {
    eventWaitlistSpotEmail,
    eventWaitlistSpotSubject,
} from "@/emails/eventWaitlistSpot";
import { loadEmailFooter } from "@/emails/footer";
import type { DeletingRelatedRecords } from "@/hooks/deleteRelatedRecords";
import { memberEventPath } from "@/memberZone/paths";
import { eventOwnPlace } from "@/utilities/eventPlace";
import { eventCancelUrl } from "@/utilities/eventRegistration";
import { getServerSideURL } from "@/utilities/getURL";
import { lockRow } from "@/utilities/lockRow";
import { languageOf } from "@/utilities/messages";
import { getEventSignupState } from "@/utilities/eventSignup";
import type {
    CollectionAfterChangeHook,
    CollectionAfterDeleteHook,
    Payload,
    PayloadRequest,
} from "payload";
import { countTakenEventSpots, toId } from "../capacity";

/**
 * Offers free spots of an event to the next members on the waitlist (first come, first served):
 * they get an email, in their own language, and the spot is reserved for them until they confirm
 * it or let it go. Safe to call at any time; it only notifies for spots that are free and not yet
 * offered. No credits are involved.
 */
export const offerEventSpots = async (
    payload: Payload,
    eventId: number,
    req?: PayloadRequest,
): Promise<void> => {
    // Keeps two simultaneous cancellations from offering the same spot twice.
    await lockRow({ payload, req }, "events", eventId);

    // Read the event with `req`, so changes in the same transaction are seen.
    const event = await payload.findByID({
        collection: "events",
        id: eventId,
        depth: 0,
        select: {
            title: true,
            startsAt: true,
            endsAt: true,
            location: true,
            address: true,
            eventStatus: true,
            signupEnabled: true,
            capacity: true,
            signupOpenAt: true,
            signupCloseAt: true,
            _status: true,
        },
        overrideAccess: true,
        req,
    });

    // No offers for a draft, an event nobody can sign up for anymore, or a full one.
    if (event._status !== "published") return;

    const taken = await countTakenEventSpots({ payload, req }, eventId);
    const state = getEventSignupState(event, taken);

    if (state === "disabled" || state === "notOpenYet" || state === "closed") {
        return;
    }

    const capacity = typeof event.capacity === "number" ? event.capacity : null;
    // No limit: everyone waiting gets an offer.
    const freeSpots =
        capacity === null ? Number.POSITIVE_INFINITY : capacity - taken;

    if (freeSpots <= 0) return;

    const { docs: waiting } = await payload.find({
        collection: "event-registrations",
        where: {
            and: [
                { event: { equals: eventId } },
                { status: { equals: "waitlist" } },
                { waitlistNotifiedAt: { exists: false } },
                { user: { exists: true } },
            ],
        },
        sort: "waitlistedAt",
        pagination: false,
        depth: 1,
        // Populated users have no email address by default.
        populate: {
            users: {
                email: true,
                name: true,
                firstName: true,
                language: true,
            },
        },
        overrideAccess: true,
        req,
    });

    if (waiting.length === 0) return;

    const footer = await loadEmailFooter(payload);
    let offered = 0;

    for (const registration of waiting) {
        if (offered >= freeSpots) break;

        const user =
            typeof registration.user === "object" ? registration.user : null;

        offered++;

        await payload.update({
            collection: "event-registrations",
            id: registration.id,
            data: { waitlistNotifiedAt: new Date().toISOString() },
            overrideAccess: true,
            req,
        });

        if (!user?.email) continue;

        const language = languageOf(user);

        try {
            await payload.sendEmail({
                to: user.email,
                subject: eventWaitlistSpotSubject(language),
                html: eventWaitlistSpotEmail({
                    name: user.firstName ?? user.name,
                    eventTitle: event.title,
                    startsAt: event.startsAt,
                    endsAt: event.endsAt ?? null,
                    location: eventOwnPlace(event),
                    language,
                    footer,
                    url: `${getServerSideURL()}${memberEventPath(eventId)}`,
                    cancelUrl: eventCancelUrl(registration.id),
                }),
            });
        } catch (error) {
            payload.logger.error({
                err: error,
                msg: `Could not send event waitlist email for registration ${registration.id}`,
            });
        }
    }
};

/**
 * Whether this registration is only going because its event is: no waitlist spots are offered
 * for an event that is being deleted. A registration deleted with its user (their account goes)
 * still frees the spot and offers it to the next member.
 */
const deletedWithItsEvent = (req: PayloadRequest, eventId: number): boolean => {
    const { deletingRelated } = req.context as {
        deletingRelated?: DeletingRelatedRecords;
    };

    return (
        deletingRelated?.collection === "event-registrations" &&
        deletingRelated.field === "event" &&
        toId(deletingRelated.id) === eventId
    );
};

export const offerEventSpotsOnRegistrationChange: CollectionAfterChangeHook =
    async ({ doc, previousDoc, operation, req }) => {
        // Only a status change can free a spot; the notification update itself keeps the status.
        if (operation !== "update" || previousDoc?.status === doc.status) {
            return doc;
        }

        const eventId = toId(doc.event);

        if (eventId) await offerEventSpots(req.payload, eventId, req);

        return doc;
    };

export const offerEventSpotsOnRegistrationDelete: CollectionAfterDeleteHook =
    async ({ doc, req }) => {
        const eventId = toId(doc.event);

        if (eventId && !deletedWithItsEvent(req, eventId)) {
            await offerEventSpots(req.payload, eventId, req);
        }

        return doc;
    };

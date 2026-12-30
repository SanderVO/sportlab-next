/**
 * Events for one member, server only: the ones they are registered or waiting for and the ones
 * they can sign up for, or one event, with the free spots, the waitlist and the resulting
 * booking state.
 *
 * Privacy: the registrations of others are only ever counted, never returned.
 */
import {
    isOccupyingStatus,
    OCCUPYING_STATUSES,
    toId,
} from "@/collections/EventRegistrations/capacity";
import { asMedia, type MemberZoneContext } from "@/memberZone/lessons";
import type {
    Event,
    EventRegistration,
    Media,
    Organization,
    User,
} from "@/payload-types";
import {
    getEventBookingState,
    type EventBookingState,
} from "@/utilities/eventBooking";
import { eventPlace, formatAddress } from "@/utilities/eventPlace";
import { eventSignupSpotsLeft } from "@/utilities/eventSignup";
import { getCachedGlobal } from "@/utilities/getGlobals";
import { convertLexicalToPlaintext } from "@payloadcms/richtext-lexical/plaintext";
import { cache } from "react";
import type { SelectType, Where } from "payload";

/** An event with everything the cards of the member zone show. */
export type MemberEvent = {
    id: number;
    title: string;
    type: Event["eventType"];
    startsAt: string;
    /** The place entered for this event; null means Sportlab itself. */
    location: string | null;
    image: Media | null;
    /** Null without a limit, and without sign-up. */
    capacity: number | null;
    freeSpots: number | null;
    signupCloseAt: string | null;
    isRescheduled: boolean;
    /** Every waitlisted member, offered or not. */
    waitlistCount: number;
    /** 1-based, null when not waiting. */
    waitlistPlace: number | null;
    /** Whether it is the final event of a program: the program shows it, not the events list. */
    isFinalEvent: boolean;
    /** Whether the member is registered or waiting. */
    isOwn: boolean;
    state: EventBookingState;
};

/** One event with what only its detail page shows. */
export type MemberEventDetail = MemberEvent & {
    description: string | null;
    /** Null when it is empty. */
    content: NonNullable<Event["content"]> | null;
    endsAt: string | null;
    /** The first date of an event that was moved. */
    previousStartsAt: string | null;
    /** Without a place of its own, Sportlab's. The address is on one line. */
    place: { name: string; address: string | null };
};

const memberEventSelect = {
    title: true,
    eventType: true,
    bannerImage: true,
    startsAt: true,
    eventStatus: true,
    location: true,
    signupEnabled: true,
    capacity: true,
    signupOpenAt: true,
    signupCloseAt: true,
} as const;

type EventDoc = Pick<Event, "id" | keyof typeof memberEventSelect>;

type RegistrationDoc = Pick<
    EventRegistration,
    "id" | "user" | "event" | "status" | "waitlistedAt" | "waitlistNotifiedAt"
>;

/** Turns events into `MemberEvent`s with one registrations query for all of them. */
const buildMemberEvents = async (
    { payload, req }: MemberZoneContext,
    user: User,
    events: EventDoc[],
): Promise<MemberEvent[]> => {
    if (events.length === 0) return [];

    const now = new Date();
    const eventIds = events.map((event) => event.id);
    const [{ docs }, { docs: programs }] = await Promise.all([
        // The override is needed for the counts, so filter by user.id below.
        payload.find({
            collection: "event-registrations",
            where: {
                and: [
                    { event: { in: eventIds } },
                    { status: { in: [...OCCUPYING_STATUSES, "waitlist"] } },
                ],
            },
            select: {
                user: true,
                event: true,
                status: true,
                waitlistedAt: true,
                waitlistNotifiedAt: true,
            },
            depth: 0,
            pagination: false,
            overrideAccess: true,
            req,
        }),
        payload.find({
            collection: "programs",
            where: { finalEvent: { in: eventIds } },
            select: { finalEvent: true },
            depth: 0,
            pagination: false,
            overrideAccess: true,
            req,
        }),
    ]);
    const registrations = docs as RegistrationDoc[];
    const finalEventIds = new Set(
        programs.map((program) => toId(program.finalEvent)),
    );

    return events.map((event): MemberEvent => {
        const ofEvent = registrations.filter(
            (registration) => toId(registration.event) === event.id,
        );
        const mine = ofEvent.find(
            (registration) => toId(registration.user) === user.id,
        );
        const waiting = ofEvent
            .filter((registration) => registration.status === "waitlist")
            .sort(
                (a, b) =>
                    (a.waitlistedAt ?? "").localeCompare(
                        b.waitlistedAt ?? "",
                    ) || a.id - b.id,
            );
        // As countTakenEventSpots: an offered spot is reserved, so it counts as taken.
        const takesSpot = (registration: RegistrationDoc) =>
            isOccupyingStatus(registration.status) ||
            Boolean(registration.waitlistNotifiedAt);
        const taken = ofEvent.filter(takesSpot).length;
        const takenByOthers = ofEvent.filter(
            (registration) => registration !== mine && takesSpot(registration),
        ).length;
        const place = mine ? waiting.indexOf(mine) : -1;
        const capacity = event.signupEnabled ? (event.capacity ?? null) : null;

        return {
            id: event.id,
            title: event.title,
            type: event.eventType,
            startsAt: event.startsAt,
            location: event.location?.trim() || null,
            image: asMedia(event.bannerImage),
            capacity,
            freeSpots: eventSignupSpotsLeft(capacity, taken),
            signupCloseAt: event.signupCloseAt ?? null,
            isRescheduled: event.eventStatus === "rescheduled",
            waitlistCount: waiting.length,
            waitlistPlace: place >= 0 ? place + 1 : null,
            isFinalEvent: finalEventIds.has(event.id),
            isOwn: mine !== undefined,
            state: getEventBookingState({
                event,
                registration: mine,
                taken: takenByOthers,
                now,
            }),
        };
    });
};

/**
 * The events still to come: first those the member is registered or waiting for (also when the
 * gym cancelled the event), then those with sign-up open, full ones included. Each by date.
 */
export const getMemberEvents = cache(
    async (context: MemberZoneContext, user: User): Promise<MemberEvent[]> => {
        const { payload, req } = context;
        const { docs: mine } = await payload.find({
            collection: "event-registrations",
            where: {
                and: [
                    { user: { equals: user.id } },
                    { status: { in: [...OCCUPYING_STATUSES, "waitlist"] } },
                ],
            },
            select: { event: true },
            depth: 0,
            pagination: false,
            overrideAccess: true,
            req,
        });
        const myEventIds = mine.flatMap(({ event }) => toId(event) ?? []);
        const shown: Where[] = [{ signupEnabled: { equals: true } }];

        if (myEventIds.length > 0) shown.push({ id: { in: myEventIds } });

        const { docs } = await payload.find({
            collection: "events",
            where: {
                and: [
                    { _status: { equals: "published" } },
                    { startsAt: { greater_than: new Date().toISOString() } },
                    { or: shown },
                ],
            },
            sort: "startsAt",
            depth: 1,
            select: memberEventSelect as SelectType,
            pagination: false,
            overrideAccess: true,
            req,
        });
        const events = await buildMemberEvents(
            context,
            user,
            docs as unknown as EventDoc[],
        );
        const own = events.filter((event) => event.isOwn);
        const open = events.filter(
            (event) =>
                !event.isOwn &&
                (event.state.kind === "open" || event.state.kind === "full"),
        );

        return [...own, ...open];
    },
);

/**
 * The events to list beside the programs: a program shows its own final event. A final event the
 * member signed up for without being in that program stays in the list, or they would lose it.
 */
export const eventsOutsidePrograms = (
    events: MemberEvent[],
    myFinalEventId: number | null,
): MemberEvent[] =>
    events.filter(
        (event) =>
            !event.isFinalEvent || (event.isOwn && event.id !== myFinalEventId),
    );

/** One published event, also when it is over or has no sign-up; null when there is none. */
export const getMemberEvent = cache(
    async (
        context: MemberZoneContext,
        user: User,
        eventId: number,
    ): Promise<MemberEventDetail | null> => {
        const { payload, req } = context;
        const [{ docs }, organization] = await Promise.all([
            payload.find({
                collection: "events",
                where: {
                    and: [
                        { id: { equals: eventId } },
                        { _status: { equals: "published" } },
                    ],
                },
                depth: 1,
                select: {
                    ...memberEventSelect,
                    description: true,
                    content: true,
                    address: true,
                    endsAt: true,
                    previousStartsAt: true,
                } as SelectType,
                limit: 1,
                pagination: false,
                overrideAccess: true,
                req,
            }),
            getCachedGlobal("organization", 1) as Promise<Organization | null>,
        ]);
        const event = docs[0] as Event | undefined;

        if (!event) return null;

        const [memberEvent] = await buildMemberEvents(context, user, [event]);

        if (!memberEvent) return null;

        const place = eventPlace(event, organization);

        return {
            ...memberEvent,
            description: event.description?.trim() || null,
            content:
                event.content &&
                convertLexicalToPlaintext({ data: event.content }).trim()
                    ? event.content
                    : null,
            endsAt: event.endsAt ?? null,
            previousStartsAt: event.previousStartsAt ?? null,
            place: {
                name: place.name,
                address: formatAddress(place.address) || null,
            },
        };
    },
);

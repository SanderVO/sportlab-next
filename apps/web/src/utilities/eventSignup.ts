/**
 * The shared contract of the event sign-up API: types and pure helpers that both the server
 * routes and client components use. Keep this file free of server-only imports.
 */

export type EventSignupState =
    | "disabled"
    | "notOpenYet"
    | "open"
    | "full"
    | "closed";

export type EventSignupStatus = {
    state: EventSignupState;
    capacity: number | null;
    spotsLeft: number | null;
    opensAt: string | null;
    member: { firstName: string; isRegistered: boolean } | null;
};

export type EventSignupResult = { ok: true } | { ok: false; error: string };

export type EventSignupEvent = {
    signupEnabled?: boolean | null;
    capacity?: number | null;
    signupOpenAt?: string | Date | null;
    signupCloseAt?: string | Date | null;
    startsAt: string | Date;
    eventStatus?: string | null;
};

export type EventSignupMember = {
    firstName: string;
    isRegistered: boolean;
};

const timeOf = (value: string | Date | null | undefined): number => {
    if (value === null || value === undefined) return Number.NaN;

    return new Date(value).getTime();
};

export const eventSignupOpensAt = (
    event: Pick<EventSignupEvent, "signupOpenAt">,
): string | null => {
    if (!event.signupOpenAt) return null;

    const date = new Date(event.signupOpenAt);

    return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

export const eventSignupSpotsLeft = (
    capacity: number | null,
    taken: number,
): number | null =>
    capacity === null ? null : Math.max(0, capacity - Math.max(0, taken));

/**
 * The state of sign-up, in this order: disabled, closed (also when the event is cancelled), not
 * open yet, full, open.
 * `taken` is the number of registrations that occupy a spot.
 */
export const getEventSignupState = (
    event: EventSignupEvent,
    taken: number,
    now: Date = new Date(),
): EventSignupState => {
    if (!event.signupEnabled) return "disabled";

    const time = now.getTime();
    const startsAt = timeOf(event.startsAt);
    const closeAt = event.signupCloseAt
        ? timeOf(event.signupCloseAt)
        : startsAt;

    if (
        event.eventStatus === "cancelled" ||
        (Number.isFinite(startsAt) && time >= startsAt) ||
        (Number.isFinite(closeAt) && time >= closeAt)
    ) {
        return "closed";
    }

    const opensAt = timeOf(event.signupOpenAt);

    if (Number.isFinite(opensAt) && time < opensAt) {
        return "notOpenYet";
    }

    const capacity = event.capacity ?? null;

    if (capacity !== null && capacity !== undefined && taken >= capacity) {
        return "full";
    }

    return "open";
};

export const buildEventSignupStatus = (
    event: EventSignupEvent,
    taken: number,
    member: EventSignupMember | null,
    now: Date = new Date(),
): EventSignupStatus => {
    const capacity = typeof event.capacity === "number" ? event.capacity : null;

    return {
        state: getEventSignupState(event, taken, now),
        capacity,
        spotsLeft: eventSignupSpotsLeft(capacity, taken),
        opensAt: eventSignupOpensAt(event),
        member,
    };
};

/**
 * The booking rules for events, without database access: used by the member actions and the
 * pages to refuse, and by the member zone to show the same outcome before someone tries. Keep
 * this file free of server-only imports.
 */

import { isOccupyingStatus } from "@/collections/EventRegistrations/capacity";
import type { Event, EventRegistration } from "@/payload-types";
import { eventSignupOpensAt, getEventSignupState } from "./eventSignup";

type EventForBooking = Pick<
    Event,
    | "eventStatus"
    | "startsAt"
    | "signupEnabled"
    | "signupOpenAt"
    | "signupCloseAt"
    | "capacity"
>;

type RegistrationForBooking = Pick<
    EventRegistration,
    "status" | "waitlistNotifiedAt"
>;

/** What a member can do with an event: the states of the event screens in the design system. */
export type EventBookingState =
    | { kind: "cancelled" }
    | { kind: "past"; wasRegistered: boolean }
    | { kind: "registered" }
    | { kind: "spotOffered" }
    | { kind: "waitlisted" }
    | { kind: "disabled" }
    | { kind: "notOpenYet"; opensAt: string }
    | { kind: "closed" }
    | { kind: "full" }
    | { kind: "open" };

export const getEventBookingState = ({
    event,
    registration,
    taken,
    now = new Date(),
}: {
    event: EventForBooking;
    registration?: RegistrationForBooking | null;
    /**
     * How many spots are taken. Leave the member's own reserved spot out when they hold an
     * offer, so they can confirm it.
     */
    taken: number;
    now?: Date;
}): EventBookingState => {
    if (event.eventStatus === "cancelled") return { kind: "cancelled" };

    const startsAt = new Date(event.startsAt).getTime();

    if (Number.isFinite(startsAt) && now.getTime() >= startsAt) {
        return {
            kind: "past",
            wasRegistered: isOccupyingStatus(registration?.status),
        };
    }

    if (isOccupyingStatus(registration?.status)) return { kind: "registered" };

    const signupState = getEventSignupState(event, taken, now);

    if (registration?.status === "waitlist") {
        // An offered spot can only be confirmed while sign-up is possible.
        if (
            registration.waitlistNotifiedAt &&
            (signupState === "open" || signupState === "full")
        ) {
            return { kind: "spotOffered" };
        }

        if (!registration.waitlistNotifiedAt) return { kind: "waitlisted" };
    }

    switch (signupState) {
        case "disabled":
            return { kind: "disabled" };
        case "notOpenYet":
            return {
                kind: "notOpenYet",
                opensAt: eventSignupOpensAt(event) ?? "",
            };
        case "closed":
            return { kind: "closed" };
        case "full":
            return { kind: "full" };
        default:
            return { kind: "open" };
    }
};

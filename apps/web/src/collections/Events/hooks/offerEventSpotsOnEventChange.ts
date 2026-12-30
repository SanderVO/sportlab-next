import { offerEventSpots } from "@/collections/EventRegistrations/hooks/notifyWaitlist";
import type { Event } from "@/payload-types";
import type { CollectionAfterChangeHook } from "payload";
import {
    liveEventStateBefore,
    type LiveEventState,
} from "./revalidateEventTimelinePages";

const sameTime = (
    before: string | null | undefined,
    after: string | null | undefined,
): boolean => {
    if (!before || !after) return before === after;

    return new Date(before).getTime() === new Date(after).getTime();
};

/** Whether this save of a published event can have freed up spots for its waitlist. */
const canFreeSpots = (before: LiveEventState, after: Event): boolean => {
    const afterCapacity =
        typeof after.capacity === "number" ? after.capacity : null;

    // More spots, or no limit anymore.
    if (
        before.capacity !== null &&
        (afterCapacity === null || afterCapacity > before.capacity)
    ) {
        return true;
    }

    return (
        (!before.signupEnabled && after.signupEnabled) ||
        !sameTime(before.signupOpenAt, after.signupOpenAt) ||
        !sameTime(before.signupCloseAt, after.signupCloseAt) ||
        (before.eventStatus === "cancelled" &&
            after.eventStatus !== "cancelled")
    );
};

/**
 * Offers spots that a save of a published event frees up: a higher or removed capacity, sign-up
 * enabled or its window moved, the event un-cancelled, or an earlier draft published. Saving a
 * draft offers nothing.
 */
export const offerEventSpotsOnEventChange: CollectionAfterChangeHook<
    Event
> = async ({ doc, operation, req }) => {
    if (operation !== "update" || doc._status !== "published") return doc;

    // The live state before this save: `previousDoc` can be a draft, so it can't say what was
    // live. Runs before revalidateEventTimelineOnChange, which clears the captured state.
    const before = liveEventStateBefore(req, doc.id);

    if (!before) return doc;

    // A draft that just went live, or a change that can free up spots.
    if (before.isPublished && !canFreeSpots(before, doc)) return doc;

    await offerEventSpots(req.payload, doc.id, req);

    return doc;
};

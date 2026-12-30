import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import { lockRow } from "@/utilities/lockRow";
import { languageOf, message } from "@/utilities/messages";
import { APIError, type CollectionBeforeChangeHook } from "payload";
import { isEventFull, isOccupyingStatus, toId } from "../capacity";

/**
 * Keeps an event within its number of spots, and maintains the waitlist timestamps.
 * - Taking a spot (a new registration, a status change into an occupying status, or an existing
 *   occupying registration moved to another event) fails when that event is full.
 * - A member can only take a spot after it was offered to them, and can only join the waitlist
 *   of an event that is full.
 */
export const enforceEventCapacity: CollectionBeforeChangeHook = async ({
    data,
    originalDoc,
    operation,
    req,
}) => {
    const status: string = data.status ?? originalDoc?.status ?? "registered";
    const previousStatus: string | undefined = originalDoc?.status;
    const eventId = toId(data.event ?? originalDoc?.event);

    if (!eventId) return data;

    // When a registration enters the waitlist, the queue starts now and no spot is offered yet.
    const entersWaitlist =
        status === "waitlist" && previousStatus !== "waitlist";

    if (entersWaitlist) {
        data.waitlistedAt = new Date().toISOString();
        data.waitlistNotifiedAt = null;
    }

    const roles = rolesOf(req.user);
    const isStaff =
        roles.includes(RolesEnum.ADMIN) || roles.includes(RolesEnum.COACH);

    const context = { payload: req.payload, req };

    // Members can only join the waitlist of a full event. The check runs under the event row's
    // lock, so joining and a spot freeing up at the same moment can't leave someone waiting
    // while a spot is free. Staff in the CMS may put a member on the waitlist at any time.
    if (entersWaitlist && !isStaff) {
        await lockRow(context, "events", eventId);

        if (!(await isEventFull(context, eventId))) {
            throw new APIError(
                message(
                    languageOf(req.user, req.headers),
                    "eventSpotsAvailable",
                ),
                400,
                undefined,
                true,
            );
        }
    }

    const movedEvent =
        originalDoc?.event !== undefined && toId(originalDoc.event) !== eventId;
    const startsOccupying =
        isOccupyingStatus(status) &&
        (!originalDoc || !isOccupyingStatus(previousStatus) || movedEvent);

    if (!startsOccupying) return data;

    // A member can only take a spot that was offered to them.
    if (
        !isStaff &&
        operation === "update" &&
        previousStatus === "waitlist" &&
        !originalDoc?.waitlistNotifiedAt
    ) {
        throw new APIError(
            message(languageOf(req.user, req.headers), "eventNoSpotYet"),
            400,
            undefined,
            true,
        );
    }

    // Serialize claims per event so two people can't both take the last spot.
    await lockRow(context, "events", eventId);

    if (await isEventFull(context, eventId, toId(originalDoc?.id))) {
        throw new APIError(
            message(languageOf(req.user, req.headers), "eventFull"),
            409,
            undefined,
            true,
        );
    }

    return data;
};

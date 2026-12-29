import { lockRow } from "@/utilities/lockRow";
import { languageOf, message } from "@/utilities/messages";
import { APIError, type CollectionBeforeChangeHook } from "payload";
import { isEventFull, isOccupyingStatus, toId } from "../capacity";

/**
 * Keeps an event within its number of spots. Taking a spot (a new registration, a status
 * change into an occupying status, or an existing occupying registration moved to another
 * event) fails when that event is full.
 */
export const enforceEventCapacity: CollectionBeforeChangeHook = async ({
    data,
    originalDoc,
    req,
}) => {
    const status: string = data.status ?? originalDoc?.status ?? "registered";
    const previousStatus: string | undefined = originalDoc?.status;
    const eventId = toId(data.event ?? originalDoc?.event);

    if (!eventId) return data;

    const movedEvent =
        originalDoc?.event !== undefined && toId(originalDoc.event) !== eventId;
    const startsOccupying =
        isOccupyingStatus(status) &&
        (!originalDoc || !isOccupyingStatus(previousStatus) || movedEvent);

    if (!startsOccupying) return data;

    // Serialize claims per event so two people can't both take the last spot.
    const context = { payload: req.payload, req };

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

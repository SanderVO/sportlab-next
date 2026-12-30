import type { Payload, PayloadRequest } from "payload";
import { toId } from "./capacity";

type Context = { payload: Payload; req?: Partial<PayloadRequest> };

/**
 * The member's place on the event's waitlist: 1 for the first in line, in the order they joined
 * (by `waitlistedAt`). Null when they are not waiting. An offered spot keeps its place: the
 * reservation is still theirs until they confirm it or let it go.
 */
export const getEventWaitlistPosition = async (
    { payload, req }: Context,
    eventId: number,
    userId: number,
): Promise<number | null> => {
    const { docs } = await payload.find({
        collection: "event-registrations",
        where: {
            and: [
                { event: { equals: eventId } },
                { status: { equals: "waitlist" } },
            ],
        },
        sort: "waitlistedAt",
        pagination: false,
        depth: 0,
        select: { user: true },
        overrideAccess: true,
        req: req as PayloadRequest,
    });

    const index = docs.findIndex((doc) => toId(doc.user) === userId);

    return index === -1 ? null : index + 1;
};

import type { Payload, PayloadRequest } from "payload";

/** Statuses that take up a spot in an event. */
export const OCCUPYING_STATUSES = ["registered", "attended"] as const;

export const isOccupyingStatus = (status: string | null | undefined): boolean =>
    OCCUPYING_STATUSES.some((occupying) => occupying === status);

export const toId = (
    value: { id?: string | number } | string | number | null | undefined,
): number | undefined => {
    const id = typeof value === "object" && value ? value.id : value;
    const parsed = typeof id === "string" ? Number(id) : id;

    return typeof parsed === "number" && !Number.isNaN(parsed)
        ? parsed
        : undefined;
};

type Context = { payload: Payload; req?: Partial<PayloadRequest> };

/** The number of spots of an event, or null when the event has no limit. */
export const getEventSpots = async (
    { payload, req }: Context,
    eventId: number,
): Promise<number | null> => {
    const event = await payload.findByID({
        collection: "events",
        id: eventId,
        depth: 0,
        select: { capacity: true },
        overrideAccess: true,
        req: req as PayloadRequest,
    });

    return typeof event.capacity === "number" ? event.capacity : null;
};

/**
 * How many spots are taken: registrations that occupy a spot, plus waitlisted members who were
 * offered a free spot (it is reserved for them). `excludeId` leaves one registration out.
 */
export const countTakenEventSpots = async (
    { payload, req }: Context,
    eventId: number,
    excludeId?: number,
): Promise<number> => {
    const { totalDocs } = await payload.count({
        collection: "event-registrations",
        where: {
            and: [
                { event: { equals: eventId } },
                ...(excludeId ? [{ id: { not_equals: excludeId } }] : []),
                {
                    or: [
                        { status: { in: [...OCCUPYING_STATUSES] } },
                        {
                            and: [
                                { status: { equals: "waitlist" } },
                                {
                                    waitlistNotifiedAt: { exists: true },
                                },
                            ],
                        },
                    ],
                },
            ],
        },
        overrideAccess: true,
        req: req as PayloadRequest,
    });

    return totalDocs;
};

export const isEventFull = async (
    context: Context,
    eventId: number,
    excludeId?: number,
): Promise<boolean> => {
    const spots = await getEventSpots(context, eventId);

    if (spots === null) return false;

    return (await countTakenEventSpots(context, eventId, excludeId)) >= spots;
};

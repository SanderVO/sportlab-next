import { userHasAdminAccess } from "@/access/admin";
import { isValidCronSecret } from "@/utilities/cronSecret";
import config from "@payload-config";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { Payload, PayloadRequest } from "payload";
import { getPayload } from "payload";

const GUEST_DATA_RETENTION_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

/**
 * Wipes the contact details of guest registrations of events that ended more than
 * GUEST_DATA_RETENTION_DAYS ago. Keeps the spot (status, event, createdAt) and marks the
 * registration with anonymizedAt. Safe to run repeatedly.
 */
const anonymizeOldEventGuests = async (payload: Payload): Promise<number> => {
    const now = new Date();
    const cutoff = now.getTime() - GUEST_DATA_RETENTION_DAYS * DAY_MS;
    const anonymizedAt = now.toISOString();
    let anonymized = 0;
    let page = 1;

    while (true) {
        const { docs: events, hasNextPage } = await payload.find({
            collection: "events",
            limit: BATCH_SIZE,
            page,
            depth: 0,
            joins: false,
            select: { startsAt: true, endsAt: true },
            overrideAccess: true,
        });

        for (const event of events) {
            const endValue = event.endsAt ?? event.startsAt;

            if (!endValue) continue;

            const end = new Date(endValue).getTime();

            if (!Number.isFinite(end) || end >= cutoff) continue;

            while (true) {
                const { docs } = await payload.find({
                    collection: "event-registrations",
                    where: {
                        and: [
                            { event: { equals: event.id } },
                            { user: { exists: false } },
                            { anonymizedAt: { exists: false } },
                        ],
                    },
                    limit: BATCH_SIZE,
                    depth: 0,
                    overrideAccess: true,
                });

                if (docs.length === 0) break;

                for (const registration of docs) {
                    await payload.update({
                        collection: "event-registrations",
                        id: registration.id,
                        data: {
                            guestFirstName: "Gast",
                            guestLastName: null,
                            guestEmail: null,
                            guestPhone: null,
                            anonymizedAt,
                        },
                        overrideAccess: true,
                    });
                    anonymized++;
                }
            }
        }

        if (!hasNextPage) break;
        page++;
    }

    return anonymized;
};

export async function POST(req: NextRequest): Promise<NextResponse> {
    try {
        const payload = await getPayload({ config });
        const { user } = await payload.auth({
            req: req as unknown as PayloadRequest,
            headers: req.headers,
        });
        const isAdmin = await userHasAdminAccess({ payload, user });
        const hasCronSecret = isValidCronSecret(
            req.headers.get("Authorization"),
        );

        if (!isAdmin && !hasCronSecret) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 },
            );
        }

        const anonymized = await anonymizeOldEventGuests(payload);

        return NextResponse.json({ ok: true, anonymized });
    } catch (err) {
        console.error("[anonymize-event-guests]", err);
        return NextResponse.json(
            { error: "Anonimiseren mislukt" },
            { status: 500 },
        );
    }
}

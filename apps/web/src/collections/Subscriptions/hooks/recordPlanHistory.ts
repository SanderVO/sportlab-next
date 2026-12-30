import type { Subscription } from "@/payload-types";
import { addToHistory } from "@/utilities/history";
import { relationshipID } from "@/utilities/relationshipID";
import type { CollectionBeforeChangeHook } from "payload";

type HistoryEntry = NonNullable<Subscription["planHistory"]>[number];

/**
 * Keeps track of which plan and status applied from when, for the credit history. Always built
 * on the stored history: whatever a request sends for it is ignored.
 */
export const recordPlanHistory: CollectionBeforeChangeHook<Subscription> = ({
    data,
    operation,
    originalDoc,
}) => {
    const isNew = operation === "create";
    const startedAt = data.startedAt ?? originalDoc?.startedAt;
    const planId = Number(relationshipID(data.plan ?? originalDoc?.plan));
    const status = data.status ?? originalDoc?.status;

    if (!Number.isInteger(planId) || !status) return data;

    const now = new Date().toISOString();
    const [first, ...rest] = isNew ? [] : (originalDoc?.planHistory ?? []);
    // A corrected start date moves the first entry along, unless it would pass the next one.
    const movesStart =
        first &&
        startedAt &&
        startedAt !== originalDoc?.startedAt &&
        (!rest[0] || new Date(startedAt) < new Date(rest[0].from));
    const stored: HistoryEntry[] = first
        ? [movesStart ? { ...first, from: startedAt } : first, ...rest]
        : [];

    return {
        ...data,
        planHistory: addToHistory(
            stored,
            {
                from: stored.length === 0 ? (startedAt ?? now) : now,
                plan: planId,
                status,
            },
            (a, b) =>
                Number(relationshipID(a.plan)) ===
                    Number(relationshipID(b.plan)) && a.status === b.status,
        ),
    };
};

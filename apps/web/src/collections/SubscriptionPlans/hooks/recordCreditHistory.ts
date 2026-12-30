import type { SubscriptionPlan } from "@/payload-types";
import { addToHistory } from "@/utilities/history";
import type { CollectionBeforeChangeHook } from "payload";

/**
 * Keeps track of how many credits the plan gave from when, so changing a plan doesn't change what
 * members see of earlier months. Whatever a request sends for it is ignored.
 */
export const recordCreditHistory: CollectionBeforeChangeHook<
    SubscriptionPlan
> = ({ data, operation, originalDoc }) => ({
    ...data,
    creditHistory: addToHistory(
        operation === "create" ? [] : (originalDoc?.creditHistory ?? []),
        {
            from: new Date().toISOString(),
            groupCreditsPerMonth:
                data.groupCreditsPerMonth ??
                originalDoc?.groupCreditsPerMonth ??
                0,
            ptCreditsPerWeek:
                data.ptCreditsPerWeek ?? originalDoc?.ptCreditsPerWeek ?? 0,
        },
        (a, b) =>
            a.groupCreditsPerMonth === b.groupCreditsPerMonth &&
            a.ptCreditsPerWeek === b.ptCreditsPerWeek,
    ),
});

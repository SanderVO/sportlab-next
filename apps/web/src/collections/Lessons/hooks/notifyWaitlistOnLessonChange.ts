import { notifyWaitlist } from "@/collections/LessonEnrollments/hooks/notifyWaitlist";
import type { CollectionAfterChangeHook } from "payload";

/** More spots (or no limit anymore), or opening the lesson, can free up spots for the waitlist. */
export const notifyWaitlistOnLessonChange: CollectionAfterChangeHook = async ({
    doc,
    previousDoc,
    operation,
    req,
}) => {
    const opened = doc.status === "open" && previousDoc?.status !== "open";

    if (
        operation !== "update" ||
        (doc.spots === previousDoc?.spots && !opened)
    ) {
        return doc;
    }

    await notifyWaitlist(req.payload, doc.id, req);

    return doc;
};

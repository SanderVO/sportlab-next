import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import { isCreditUsed } from "@/utilities/credits";
import { languageOf, message } from "@/utilities/messages";
import { APIError, type CollectionBeforeChangeHook } from "payload";
import { toId } from "../waitlist";

/**
 * Keeps a member from moving an enrollment onto the waitlist to get a used credit back.
 * An enrollment on the waitlist costs no credit, so a member may only join it from a cancelled
 * enrollment whose credit was returned. A cancelled enrollment that kept its credit (cancelled
 * less than 5 minutes before the start) and one that still takes a spot are refused.
 * Admins and coaches may still move an enrollment to the waitlist.
 */
export const enforceWaitlistEntry: CollectionBeforeChangeHook = async ({
    data,
    originalDoc,
    operation,
    req,
}) => {
    const status: string = data.status ?? originalDoc?.status ?? "assigned";

    if (
        operation !== "update" ||
        status !== "waitlisted" ||
        originalDoc?.status === "waitlisted" ||
        !req.user
    ) {
        return data;
    }

    const roles = rolesOf(req.user);

    if (roles.includes(RolesEnum.ADMIN) || roles.includes(RolesEnum.COACH)) {
        return data;
    }

    const refusal = () =>
        new APIError(
            message(languageOf(req.user, req.headers), "cannotJoinWaitlist"),
            400,
            undefined,
            true,
        );

    if (originalDoc?.status !== "cancelled") {
        throw refusal();
    }

    const lessonId = toId(data.lesson ?? originalDoc.lesson);

    if (!lessonId) return data;

    const lesson = await req.payload.findByID({
        collection: "lessons",
        id: lessonId,
        depth: 0,
        select: { startDate: true },
        overrideAccess: true,
        req,
    });

    if (
        lesson.startDate &&
        isCreditUsed({
            status: "cancelled",
            cancelledAt: originalDoc.cancelledAt,
            lessonStart: lesson.startDate,
        })
    ) {
        throw refusal();
    }

    return data;
};

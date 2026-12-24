import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import { lessonRefusal } from "@/utilities/bookingRules";
import { languageOf, message, type MessageKey } from "@/utilities/messages";
import { APIError, type CollectionBeforeChangeHook } from "payload";
import { toId } from "../waitlist";

/**
 * What a member may do with their own enrollment, also straight through the API:
 * - book or join the waitlist only while the lesson is open and hasn't started
 * - cancel until the lesson starts; leaving the waitlist is always possible
 * - never set or undo `started` and `completed`
 * Admins and coaches may do all of it: they plan personal training and correct records.
 */
export const enforceMemberBooking: CollectionBeforeChangeHook = async ({
    data,
    originalDoc,
    req,
}) => {
    const status: string = data.status ?? originalDoc?.status ?? "assigned";
    const previousStatus: string | undefined = originalDoc?.status;

    if (!req.user || status === previousStatus) return data;

    const roles = rolesOf(req.user);

    if (roles.includes(RolesEnum.ADMIN) || roles.includes(RolesEnum.COACH)) {
        return data;
    }

    const refuse = (key: MessageKey) =>
        new APIError(
            message(languageOf(req.user, req.headers), key),
            400,
            undefined,
            true,
        );

    if (
        !["assigned", "waitlisted", "cancelled"].includes(status) ||
        previousStatus === "started" ||
        previousStatus === "completed"
    ) {
        throw refuse("cannotChangeEnrollment");
    }

    if (status === "cancelled" && previousStatus === "waitlisted") return data;

    const lessonId = toId(data.lesson ?? originalDoc?.lesson);

    if (!lessonId) return data;

    const lesson = await req.payload.findByID({
        collection: "lessons",
        id: lessonId,
        depth: 0,
        select: { type: true, status: true, startDate: true, endDate: true },
        overrideAccess: true,
        req,
    });
    const refusal = lessonRefusal(lesson);

    if (status === "cancelled") {
        // A closed lesson can still be cancelled: a coach may have booked the member in.
        if (refusal === "lessonOver" || refusal === "lessonStarted") {
            throw refuse(refusal);
        }

        return data;
    }

    if (refusal) throw refuse(refusal);

    return data;
};

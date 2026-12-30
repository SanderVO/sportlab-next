"use server";

import {
    isOccupyingStatus,
    OCCUPYING_STATUSES,
} from "@/collections/LessonEnrollments/waitlist";
import { lessonRefusal } from "@/utilities/bookingRules";
import { message } from "@/utilities/messages";
import {
    actionError,
    getLessonActionContext,
    refreshMemberZone,
    type ActionResult,
} from "./lessonActionContext";

/**
 * Enrols the signed-in user in a lesson. Also covers confirming a spot that was offered from the
 * waitlist and taking up a cancelled enrollment again. The enrollment hooks decide whether it is
 * allowed (spots left, credits left) and answer in the user's language.
 */
export const enrollInLesson = async (
    lessonId: number,
): Promise<ActionResult> => {
    const { payload, user, language } = await getLessonActionContext();

    if (!user) return { ok: false, error: message(language, "notSignedIn") };

    try {
        const lesson = await payload
            .findByID({
                collection: "lessons",
                id: lessonId,
                depth: 0,
                select: {
                    type: true,
                    status: true,
                    startDate: true,
                    endDate: true,
                },
                overrideAccess: true,
            })
            .catch(() => null);

        if (!lesson) {
            return { ok: false, error: message(language, "lessonNotFound") };
        }

        // Also for coaches, who the hooks let through: here they book as a member.
        const refusal = lessonRefusal(lesson);

        if (refusal) return { ok: false, error: message(language, refusal) };

        const { docs } = await payload.find({
            collection: "lesson-enrollments",
            where: {
                and: [
                    { user: { equals: user.id } },
                    { lesson: { equals: lessonId } },
                ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
        });
        const existing = docs[0];

        if (existing && isOccupyingStatus(existing.status)) {
            return { ok: false, error: message(language, "alreadyEnrolled") };
        }

        // Access rules don't let members create enrollments themselves, so this runs with full
        // access but as the member: the hooks still see who is asking.
        if (existing) {
            await payload.update({
                collection: "lesson-enrollments",
                id: existing.id,
                data: { status: "assigned" },
                user,
                overrideAccess: true,
            });
        } else {
            await payload.create({
                collection: "lesson-enrollments",
                data: { user: user.id, lesson: lessonId, status: "assigned" },
                user,
                overrideAccess: true,
            });
        }

        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return actionError(error, language);
    }
};

/**
 * Cancels the signed-in user's booking ("Afmelden"), until the lesson starts. Cancelling less than
 * 5 minutes before the start keeps the credit used (see src/utilities/credits.ts).
 */
export const cancelLessonEnrollment = async (
    lessonId: number,
): Promise<ActionResult> => {
    const { payload, user, language } = await getLessonActionContext();

    if (!user) return { ok: false, error: message(language, "notSignedIn") };

    try {
        const { docs } = await payload.find({
            collection: "lesson-enrollments",
            where: {
                and: [
                    { user: { equals: user.id } },
                    { lesson: { equals: lessonId } },
                    { status: { in: [...OCCUPYING_STATUSES] } },
                ],
            },
            limit: 1,
            depth: 1,
            overrideAccess: true,
        });
        const enrollment = docs[0];

        if (!enrollment) {
            return { ok: false, error: message(language, "notEnrolled") };
        }

        // Also for coaches, who the hooks let through.
        const refusal =
            typeof enrollment.lesson === "object"
                ? lessonRefusal(enrollment.lesson)
                : null;

        if (refusal === "lessonOver" || refusal === "lessonStarted") {
            return { ok: false, error: message(language, refusal) };
        }

        // Cancelling (not deleting) keeps the record and frees the spot for the waitlist.
        await payload.update({
            collection: "lesson-enrollments",
            id: enrollment.id,
            data: { status: "cancelled" },
            user,
            overrideAccess: true,
        });

        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return actionError(error, language);
    }
};

"use server";

import {
    saveMemberExerciseLog,
    type ExerciseLogEntry,
} from "@/memberZone/exerciseLog";
import { message } from "@/utilities/messages";
import {
    actionError,
    getLessonActionContext,
    memberOf,
    refreshMemberZone,
    type ActionResult,
} from "./lessonActionContext";

/**
 * Saves one tick or one exercise's fields in the signed-in member's own lesson log. Every check
 * and the input validation run on the server: a member can only change the four log fields of an
 * exercise in their own log.
 */
export const saveExerciseLog = async (
    lessonId: number,
    entry: ExerciseLogEntry,
): Promise<ActionResult> => {
    const {
        payload,
        user: authUser,
        language,
    } = await getLessonActionContext();
    const user = memberOf(authUser);

    if (!user) return { ok: false, error: message(language, "notSignedIn") };

    try {
        const result = await saveMemberExerciseLog(
            { payload },
            user,
            lessonId,
            entry,
        );

        if (!result.ok) {
            const key =
                result.reason === "lessonNotFound" ||
                result.reason === "lessonCancelled" ||
                result.reason === "notEnrolled"
                    ? result.reason
                    : "genericError";

            return { ok: false, error: message(language, key) };
        }

        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return actionError(error, language);
    }
};

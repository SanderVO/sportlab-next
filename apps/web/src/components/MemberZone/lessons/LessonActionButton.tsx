"use client";

import type { ActionResult } from "@/actions/lessonActionContext";
import { enrollInLesson } from "@/actions/LessonEnrollmentActions";
import {
    joinLessonWaitlist,
    leaveLessonWaitlist,
} from "@/actions/LessonWaitlistActions";
import { BookingButton, type BookingButtonProps } from "../BookingButton";

export type LessonAction = "enroll" | "joinWaitlist" | "leaveWaitlist";

const actions: Record<
    LessonAction,
    (lessonId: number) => Promise<ActionResult>
> = {
    // Also confirms a spot that was offered from the waitlist.
    enroll: enrollInLesson,
    joinWaitlist: joinLessonWaitlist,
    leaveWaitlist: leaveLessonWaitlist,
};

/** A booking button for a lesson. */
export function LessonActionButton({
    action,
    lessonId,
    ...props
}: BookingButtonProps & { action: LessonAction; lessonId: number }) {
    return (
        <BookingButton {...props} action={() => actions[action](lessonId)} />
    );
}

import type { Lesson, LessonEnrollment } from "@/payload-types";
import { isOccupyingStatus } from "@/collections/LessonEnrollments/waitlist";
import { isCreditUsed, type CreditBalance } from "./credits";

/**
 * The booking rules for members, without database access: used by the enrollment hooks and actions
 * to refuse, and by the pages to show the same outcome before someone tries.
 */

type LessonForBooking = Pick<
    Lesson,
    "type" | "status" | "startDate" | "endDate"
>;

type EnrollmentForBooking = Pick<
    LessonEnrollment,
    "status" | "attendance" | "waitlistNotifiedAt"
> & {
    /** Set when the status became cancelled. Optional so partial enrollments stay valid. */
    cancelledAt?: string | null;
};

/** The lesson types members book themselves; personal training is planned by a coach. */
export const MEMBER_BOOKABLE_TYPES = ["group", "semi_pt", "open_gym"] as const;

/** Members book every type themselves, except personal training: a coach plans that with them. */
export const isMemberBookable = (type: string | null | undefined): boolean =>
    MEMBER_BOOKABLE_TYPES.some((bookable) => bookable === type);

export const isPast = (date: string | null | undefined, now: Date): boolean =>
    Boolean(date) && new Date(date as string).getTime() <= now.getTime();

export type LessonRefusal =
    | "lessonCancelled"
    | "lessonClosed"
    | "lessonOver"
    | "lessonStarted";

/** Why nobody can book this lesson (or join its waitlist) themselves, or null when they can. */
export const lessonRefusal = (
    lesson: LessonForBooking,
    now = new Date(),
): LessonRefusal | null => {
    if (lesson.status === "cancelled") return "lessonCancelled";
    if (isPast(lesson.endDate, now)) return "lessonOver";
    if (isPast(lesson.startDate, now)) return "lessonStarted";
    if (lesson.status !== "open" || !isMemberBookable(lesson.type)) {
        return "lessonClosed";
    }

    return null;
};

export type CreditRefusal =
    | "notInSubscription"
    | "subscriptionInactive"
    | "noCredits";

/** Why this balance doesn't cover a booking, or null when it does. */
export const creditRefusal = (
    balance: Pick<
        CreditBalance,
        "access" | "planCredits" | "adjustments" | "left"
    >,
): CreditRefusal | null => {
    if (balance.left >= 1) return null;
    if (balance.access === "none") return "notInSubscription";
    if (balance.access === "inactive") return "subscriptionInactive";
    if (balance.planCredits === 0 && balance.adjustments <= 0) {
        return "notInSubscription";
    }

    return "noCredits";
};

/**
 * Whether the member followed this lesson ("Gevolgd"): it went ahead, it is over, they had a spot
 * and weren't marked as a no-show. Nothing sets the status `completed`, so don't rely on it.
 */
export const isFollowed = (
    enrollment: Pick<EnrollmentForBooking, "status" | "attendance">,
    lesson: Pick<LessonForBooking, "status" | "startDate" | "endDate">,
    now = new Date(),
): boolean =>
    isOccupyingStatus(enrollment.status) &&
    enrollment.attendance !== "absent" &&
    lesson.status !== "cancelled" &&
    isPast(lesson.endDate ?? lesson.startDate, now);

/** What a member can do with a lesson: the states of LessonCard and LessonRow in the design system. */
export type BookingState =
    | { kind: "cancelled" }
    | { kind: "followed" }
    | { kind: "missed" }
    | { kind: "past" }
    | { kind: "enrolled"; canCancel: boolean }
    | { kind: "spotOffered"; refusal: CreditRefusal | null }
    | { kind: "waitlisted" }
    | { kind: "closed" }
    | { kind: "ownLesson" }
    | { kind: "full" }
    | { kind: "refused"; refusal: CreditRefusal }
    | { kind: "open" };

/**
 * Whether this enrollment was cancelled so late that its credit stayed used: taking it up again
 * then costs no *new* credit (see `enforceCredits`), so the credit check may not refuse it.
 */
const isLateCancellation = (
    enrollment: EnrollmentForBooking | null | undefined,
    lessonStart: string | null | undefined,
): boolean =>
    enrollment?.status === "cancelled" &&
    typeof lessonStart === "string" &&
    isCreditUsed({
        status: "cancelled",
        cancelledAt: enrollment.cancelledAt,
        lessonStart,
    });

export const getBookingState = ({
    lesson,
    enrollment,
    freeSpots,
    credit,
    isOwnLesson = false,
    now = new Date(),
}: {
    lesson: LessonForBooking;
    enrollment?: EnrollmentForBooking | null;
    /** Null when the lesson has no limit. */
    freeSpots: number | null;
    /** Null when the lesson costs this person no credit (open gym, coaches). */
    credit: CreditBalance | null;
    /** Whether this person is a coach of the lesson: they can't take part in it. */
    isOwnLesson?: boolean;
    now?: Date;
}): BookingState => {
    if (lesson.status === "cancelled") return { kind: "cancelled" };

    const hasSpot = isOccupyingStatus(enrollment?.status);

    if (isPast(lesson.endDate ?? lesson.startDate, now)) {
        if (!enrollment || !hasSpot) return { kind: "past" };

        return {
            kind: isFollowed(enrollment, lesson, now) ? "followed" : "missed",
        };
    }

    const started = isPast(lesson.startDate, now);

    if (hasSpot) {
        return {
            kind: "enrolled",
            canCancel: !started && enrollment?.status === "assigned",
        };
    }

    if (started) return { kind: "past" };
    // Someone who was already waiting when they became the coach can still leave the waitlist.
    if (isOwnLesson && enrollment?.status !== "waitlisted") {
        return { kind: "ownLesson" };
    }
    if (lessonRefusal(lesson, now)) return { kind: "closed" };

    // Taking up a late-cancelled enrollment again costs no new credit, so a member without
    // credits left may still book it (and joins the waitlist of a full lesson as usual).
    const lateCancelled = isLateCancellation(enrollment, lesson.startDate);
    const refusal = credit && !lateCancelled ? creditRefusal(credit) : null;

    if (enrollment?.status === "waitlisted") {
        return enrollment.waitlistNotifiedAt
            ? { kind: "spotOffered", refusal }
            : { kind: "waitlisted" };
    }

    // The waitlist costs no credit, so a full lesson comes before the credit check.
    if (freeSpots !== null && freeSpots <= 0) return { kind: "full" };

    return refusal ? { kind: "refused", refusal } : { kind: "open" };
};

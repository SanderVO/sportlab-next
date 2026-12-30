/**
 * The lists of one member, server only: the upcoming lessons and the next one (Overzicht), the
 * history with its outcomes (Gevolgde lessen) and the "new member" check for the hero. The
 * reads without options are cached per request, so a layout and a page that both need one run it
 * once (`cache` compares arguments by reference, so an options object would never hit).
 */
import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import {
    asMedia,
    buildMemberLessons,
    memberLessonCoaches,
    memberLessonPopulate,
    memberLessonSelect,
    type LessonDoc,
    type MemberLesson,
    type MemberLessonCoach,
    type MemberZoneContext,
} from "@/memberZone/lessons";
import {
    OCCUPYING_STATUSES,
    toId,
} from "@/collections/LessonEnrollments/waitlist";
import { isFollowed } from "@/utilities/bookingRules";
import { isCreditUsed } from "@/utilities/credits";
import type { LessonType } from "@/utilities/creditPeriod";
import type { Lesson, LessonEnrollment, Media, User } from "@/payload-types";
import { cache } from "react";
import type { SelectType, Where } from "payload";

/** The lessons that haven't ended: their end, or their start without an end, is still ahead. */
const notEnded = (now: string): Where => ({
    or: [
        { endDate: { greater_than: now } },
        { startDate: { greater_than: now } },
    ],
});

/** The lessons that are over: their end, or their start without an end, is in the past. */
const ended = (now: string): Where => ({
    or: [
        { endDate: { less_than_equal: now } },
        {
            and: [
                { endDate: { exists: false } },
                { startDate: { less_than_equal: now } },
            ],
        },
    ],
});

/**
 * The lessons the member still has ahead: their enrollment takes a spot or waits for one, and
 * the lesson hasn't ended. Soonest first. A lesson the gym cancelled stays in, with its state.
 */
export const getUpcomingEnrollments = cache(
    async (context: MemberZoneContext, user: User): Promise<MemberLesson[]> => {
        const { payload, req } = context;
        const now = new Date().toISOString();

        const { docs: mine } = await payload.find({
            collection: "lesson-enrollments",
            where: {
                and: [
                    { user: { equals: user.id } },
                    {
                        status: { in: [...OCCUPYING_STATUSES, "waitlisted"] },
                    },
                ],
            },
            select: { lesson: true },
            depth: 0,
            pagination: false,
            overrideAccess: true,
            req,
        });
        const lessonIds = mine.flatMap((enrollment) => {
            const lessonId = toId(enrollment.lesson);

            return lessonId === undefined ? [] : [lessonId];
        });

        if (lessonIds.length === 0) return [];

        const { docs } = await payload.find({
            collection: "lessons",
            where: {
                and: [{ id: { in: lessonIds } }, notEnded(now)],
            },
            sort: "startDate",
            depth: 2,
            select: memberLessonSelect as SelectType,
            populate: memberLessonPopulate,
            pagination: false,
            overrideAccess: true,
            req,
        });

        return buildMemberLessons(
            context,
            user,
            docs as unknown as LessonDoc[],
        );
    },
);

type WorkoutBlock = NonNullable<Lesson["workoutBlocks"]>[number];

/** What the next-lesson panel shows of a workout block. */
export type NextLessonBlock = {
    name: string;
    timerMode: WorkoutBlock["timerMode"];
    duration: number | null;
};

export type NextMemberLesson = MemberLesson & {
    workoutBlocks: NextLessonBlock[];
};

/** The lesson rows of the next-lesson panel: the list fields plus its workout blocks. */
const nextLessonSelect = {
    ...memberLessonSelect,
    workoutBlocks: { name: true, timerMode: true, duration: true },
} as const;

/**
 * The first lesson that still has to start and that the member has a spot in, with its workout
 * blocks, or null. The Overzicht panel ("Volgende les") shows it. A lesson the gym cancelled is
 * skipped: the upcoming list shows that one.
 */
export const getNextLesson = cache(
    async (
        context: MemberZoneContext,
        user: User,
    ): Promise<NextMemberLesson | null> => {
        const { payload, req } = context;
        const now = new Date().toISOString();

        const { docs: mine } = await payload.find({
            collection: "lesson-enrollments",
            where: {
                and: [
                    { user: { equals: user.id } },
                    { status: { in: [...OCCUPYING_STATUSES] } },
                ],
            },
            select: { lesson: true },
            depth: 0,
            pagination: false,
            overrideAccess: true,
            req,
        });
        const lessonIds = mine.flatMap((enrollment) => {
            const lessonId = toId(enrollment.lesson);

            return lessonId === undefined ? [] : [lessonId];
        });

        if (lessonIds.length === 0) return null;

        const { docs } = await payload.find({
            collection: "lessons",
            where: {
                and: [
                    { id: { in: lessonIds } },
                    { startDate: { greater_than: now } },
                    { status: { not_equals: "cancelled" } },
                ],
            },
            sort: "startDate",
            limit: 1,
            depth: 2,
            select: nextLessonSelect as SelectType,
            populate: memberLessonPopulate,
            pagination: false,
            overrideAccess: true,
            req,
        });

        const lesson = docs[0] as
            | (LessonDoc & {
                  workoutBlocks?: WorkoutBlock[] | null;
              })
            | undefined;

        if (!lesson) return null;

        const [memberLesson] = await buildMemberLessons(context, user, [
            lesson,
        ]);

        if (!memberLesson) return null;

        return {
            ...memberLesson,
            workoutBlocks: (lesson.workoutBlocks ?? []).map((block) => ({
                name: block.name ?? "",
                timerMode: block.timerMode ?? null,
                duration: block.duration ?? null,
            })),
        };
    },
);

/** The page size of the history. */
const PAST_PAGE_SIZE = 5;

/** What became of the member's booking. */
export type PastEnrollmentOutcome =
    | "followed"
    | "missed"
    | "cancelled"
    | "cancelledLate";

/** One lesson of the history (Gevolgde lessen). */
export type PastEnrollment = {
    /** The lesson id. */
    id: number;
    title: string;
    type: LessonType;
    startDate: string;
    endDate: string | null;
    image: Media | null;
    coaches: MemberLessonCoach[];
    outcome: PastEnrollmentOutcome;
    /** How much of the workout was logged; null when it has no exercises. */
    logged: { done: number; total: number } | null;
};

/** How a lesson that is over ended for the member. */
export const outcomeOf = (
    enrollment: {
        status: LessonEnrollment["status"];
        attendance?: LessonEnrollment["attendance"];
        cancelledAt?: string | null;
    },
    lesson: Pick<LessonDoc, "status" | "startDate" | "endDate">,
): PastEnrollmentOutcome => {
    // A late cancellation keeps the credit used, so it is a different outcome than a plain one.
    if (enrollment.status === "cancelled") {
        return isCreditUsed({
            status: "cancelled",
            cancelledAt: enrollment.cancelledAt,
            lessonStart: lesson.startDate,
        })
            ? "cancelledLate"
            : "cancelled";
    }

    // Never the status `completed`: "followed" is what actually happened.
    return isFollowed(
        {
            status: enrollment.status,
            attendance: enrollment.attendance,
        },
        {
            status: lesson.status,
            startDate: lesson.startDate,
            endDate: lesson.endDate,
        },
    )
        ? "followed"
        : "missed";
};

type TrackingDoc = {
    lesson?: number | { id: number } | null;
    workoutBlocks?: Array<{
        exercises?: Array<{ completed?: boolean | null }>;
    }> | null;
};

const loggedOf = (
    tracking: TrackingDoc | undefined,
): PastEnrollment["logged"] => {
    const exercises = (tracking?.workoutBlocks ?? []).flatMap(
        (block) => block.exercises ?? [],
    );

    if (exercises.length === 0) return null;

    return {
        done: exercises.filter((exercise) => exercise.completed).length,
        total: exercises.length,
    };
};

/**
 * The lessons the member was in, once they were over and weren't cancelled by the gym: newest
 * first, 5 at a time unless `limit` says otherwise, sorted and paged in the database. `page` is
 * 1-based. `followedOnly` leaves out the cancelled and missed ones, for the logbook.
 */
export const getPastEnrollments = async (
    context: MemberZoneContext,
    user: User,
    {
        page = 1,
        limit = PAST_PAGE_SIZE,
        followedOnly = false,
    }: { page?: number; limit?: number; followedOnly?: boolean } = {},
): Promise<{ items: PastEnrollment[]; hasMore: boolean }> => {
    const { payload, req } = context;
    const nowIso = new Date().toISOString();

    // The four statuses that have an outcome; the waitlist never made it into the lesson.
    const { docs: mine } = await payload.find({
        collection: "lesson-enrollments",
        where: {
            and: [
                { user: { equals: user.id } },
                { status: { in: [...OCCUPYING_STATUSES, "cancelled"] } },
            ],
        },
        select: {
            lesson: true,
            status: true,
            attendance: true,
            cancelledAt: true,
        },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
    });
    const myEnrollments = new Map<
        number,
        {
            status: LessonEnrollment["status"];
            attendance?: LessonEnrollment["attendance"];
            cancelledAt?: string | null;
        }
    >();

    for (const enrollment of mine as unknown as Array<{
        lesson?: number | { id: number } | null;
        status: LessonEnrollment["status"];
        attendance?: LessonEnrollment["attendance"];
        cancelledAt?: string | null;
    }>) {
        const lessonId = toId(enrollment.lesson);
        const isLeftOut =
            followedOnly &&
            (enrollment.status === "cancelled" ||
                enrollment.attendance === "absent");

        if (lessonId !== undefined && !isLeftOut) {
            myEnrollments.set(lessonId, enrollment);
        }
    }

    if (myEnrollments.size === 0) return { items: [], hasMore: false };

    // Newest first, one page. Payload can't sort an enrollment query by its lesson's start
    // date on Postgres, so the ids of my lessons go in and the lessons come out in order.
    const { docs, hasNextPage } = await payload.find({
        collection: "lessons",
        where: {
            and: [
                { id: { in: [...myEnrollments.keys()] } },
                ended(nowIso),
                { status: { not_equals: "cancelled" } },
            ],
        },
        sort: "-startDate",
        limit,
        page: Math.max(1, page),
        depth: 2,
        select: memberLessonSelect as SelectType,
        populate: memberLessonPopulate,
        overrideAccess: true,
        req,
    });

    const rows = (docs as unknown as LessonDoc[]).flatMap((lesson) => {
        const enrollment = myEnrollments.get(lesson.id);

        return enrollment ? [{ lesson, enrollment }] : [];
    });

    // The exercise log of the whole page in one query.
    const { docs: tracking } = await payload.find({
        collection: "lesson-exercise-tracking",
        where: {
            and: [
                { user: { equals: user.id } },
                {
                    lesson: {
                        in: rows.map(({ lesson }) => lesson.id),
                    },
                },
            ],
        },
        select: {
            lesson: true,
            workoutBlocks: { exercises: { completed: true } },
        },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
    });
    const trackingByLesson = new Map<number, TrackingDoc>();

    for (const doc of tracking as unknown as TrackingDoc[]) {
        const lessonId = toId(doc.lesson);

        if (lessonId !== undefined) trackingByLesson.set(lessonId, doc);
    }

    return {
        items: rows.map(({ lesson, enrollment }): PastEnrollment => ({
            id: lesson.id,
            title: lesson.title ?? "",
            type: lesson.type,
            startDate: lesson.startDate,
            endDate: lesson.endDate,
            image: asMedia(lesson.image),
            coaches: memberLessonCoaches(lesson.coaches),
            outcome: outcomeOf(enrollment, lesson),
            logged: loggedOf(trackingByLesson.get(lesson.id)),
        })),
        hasMore: hasNextPage,
    };
};

/**
 * Whether the member is brand new: without a booking (cancelled ones don't count), a program
 * and a health measurement. The Overzicht shows them the new-member hero instead. Never for
 * coaches and admins: the first steps are not for them.
 */
export const isNewMember = cache(
    async (context: MemberZoneContext, user: User): Promise<boolean> => {
        const { payload, req } = context;
        const roles = rolesOf(user);

        if (
            roles.includes(RolesEnum.ADMIN) ||
            roles.includes(RolesEnum.COACH)
        ) {
            return false;
        }

        const [enrollments, programs, measurements] = await Promise.all([
            payload.count({
                collection: "lesson-enrollments",
                where: {
                    and: [
                        { user: { equals: user.id } },
                        { status: { not_equals: "cancelled" } },
                    ],
                },
                overrideAccess: true,
                req,
            }),
            payload.count({
                collection: "program-enrollments",
                where: { user: { equals: user.id } },
                overrideAccess: true,
                req,
            }),
            payload.count({
                collection: "health-measurements",
                where: { user: { equals: user.id } },
                overrideAccess: true,
                req,
            }),
        ]);

        return (
            enrollments.totalDocs === 0 &&
            programs.totalDocs === 0 &&
            measurements.totalDocs === 0
        );
    },
);

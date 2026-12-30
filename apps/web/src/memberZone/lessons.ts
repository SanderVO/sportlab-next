/**
 * Lessons for one member, server only: a week of the calendar (Lessen) or one lesson, with the
 * free spots, the waitlist, the member's own enrollment, their credits and the resulting booking
 * state. A fixed number of queries per call, whatever the week holds: the lessons, all their
 * enrollments in one go, and the credits once per type and period.
 *
 * Privacy: the enrollments of other members are only ever counted (spots, waitlist places), and
 * of a coach only the first name and the avatar leave this module.
 */
import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import {
    isOccupyingStatus,
    toId,
} from "@/collections/LessonEnrollments/waitlist";
import {
    getBookingState,
    MEMBER_BOOKABLE_TYPES,
    type BookingState,
} from "@/utilities/bookingRules";
import { createCreditLookup, type CreditBalance } from "@/utilities/credits";
import type { LessonType } from "@/utilities/creditPeriod";
import type { Lesson, LessonEnrollment, Media, User } from "@/payload-types";
import config from "@payload-config";
import { cache } from "react";
import {
    getPayload,
    type Payload,
    type PayloadRequest,
    type SelectType,
    type Where,
} from "payload";

/** The Payload instance to query with, and optionally the request to run inside. */
export type MemberZoneContext = {
    payload: Payload;
    req?: Partial<PayloadRequest>;
};

/** The context of one member-zone render: cached per request, so shared reads run once. */
export const getMemberZoneContext = cache(
    async (): Promise<MemberZoneContext> => ({
        payload: await getPayload({ config }),
    }),
);

/** What the member zone shows of a coach. */
export type MemberLessonCoach = {
    firstName: string;
    avatar: Media | null;
};

/** A lesson with everything the lists and cards of the member zone show. */
export type MemberLesson = {
    id: number;
    title: string;
    type: LessonType;
    startDate: string;
    endDate: string | null;
    coaches: MemberLessonCoach[];
    image: Media | null;
    spots: number | null;
    freeSpots: number | null;
    /** Every waitlisted enrollment, offered or not. */
    waitlistCount: number;
    /** 1-based, null when not waiting. */
    waitlistPlace: number | null;
    /** Why the gym cancelled this lesson, shown to participants. */
    cancelReason: string | null;
    /** Whether the member has (or had) a spot, also when the gym cancelled the lesson. */
    hasSpot: boolean;
    state: BookingState;
    /** Credits for the period of this lesson; null when it costs this person none. */
    credit: CreditBalance | null;
};

/** What a lesson query selects: the template so its image can resolve without another query. */
export const memberLessonSelect = {
    title: true,
    type: true,
    status: true,
    startDate: true,
    endDate: true,
    spots: true,
    cancelReason: true,
    image: true,
    template: true,
    coaches: { firstName: true, avatar: true },
} as const;

/**
 * Trims what the populated relations return: of coaches only the first name and avatar, and of a
 * template only its image. Without this the resolveCardImage hook would fetch every template
 * separately, one query per lesson without an image of its own.
 */
export const memberLessonPopulate = {
    users: { firstName: true, avatar: true },
    "lesson-templates": { image: true },
} as const;

/** A lesson as the select above returns it (once the resolveCardImage hook has run). */
export type LessonDoc = {
    id: number;
    title?: string | null;
    type: LessonType;
    status: Lesson["status"];
    startDate: string;
    endDate: string | null;
    spots?: number | null;
    cancelReason?: string | null;
    image?: number | Media | null;
    coaches?: unknown;
};

type EnrollmentStatus = LessonEnrollment["status"];

/** An enrollment as the count query returns it: no names, just the user id to find mine. */
export type EnrollmentDoc = {
    id: number;
    user?: number | { id: number };
    lesson?: number | { id: number } | null;
    status: EnrollmentStatus;
    attendance?: LessonEnrollment["attendance"];
    waitlistedAt?: string | null;
    waitlistNotifiedAt?: string | null;
    cancelledAt?: string | null;
};

/** A media value from a populated relation, or null when there is none. */
export const asMedia = (value: unknown): Media | null =>
    typeof value === "object" && value !== null ? (value as Media) : null;

/** Of coaches, only the first name and the avatar leave the module. */
export const memberLessonCoaches = (coaches: unknown): MemberLessonCoach[] =>
    Array.isArray(coaches)
        ? coaches.flatMap((coach) => {
              if (typeof coach !== "object" || coach === null) return [];

              const { firstName, avatar } = coach as {
                  firstName?: string | null;
                  avatar?: unknown;
              };

              return [
                  {
                      firstName: firstName ?? "",
                      avatar: asMedia(avatar),
                  },
              ];
          })
        : [];

/**
 * Turns the selected lesson rows into `MemberLesson`s: one enrollments query for all of them,
 * one credit balance per type and period, and the booking state per lesson. Callers must pass
 * lessons with a start date.
 */
export const buildMemberLessons = async (
    { payload, req }: MemberZoneContext,
    user: User,
    lessons: LessonDoc[],
    now = new Date(),
): Promise<MemberLesson[]> => {
    if (lessons.length === 0) return [];

    const lessonIds = lessons.map((lesson) => lesson.id);
    const roles = rolesOf(user);
    // Coaches and admins book without credits, so none are shown for their own bookings either.
    const needsCredits =
        !roles.includes(RolesEnum.ADMIN) && !roles.includes(RolesEnum.COACH);
    const creditOf = needsCredits
        ? createCreditLookup({ payload, req }, user.id)
        : null;

    // Every enrollment of every lesson in one query: the counts and waitlist places of the
    // others, and this member's own enrollment. The override is needed for the counts, so
    // filter by user.id here instead of in the query.
    const { docs } = await payload.find({
        collection: "lesson-enrollments",
        where: { lesson: { in: lessonIds } },
        select: {
            lesson: true,
            user: true,
            status: true,
            attendance: true,
            waitlistedAt: true,
            waitlistNotifiedAt: true,
            cancelledAt: true,
        },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
    });

    const byLesson = new Map<number, EnrollmentDoc[]>();

    for (const enrollment of docs as unknown as EnrollmentDoc[]) {
        const lessonId = toId(enrollment.lesson);

        if (lessonId === undefined) continue;

        const ofLesson = byLesson.get(lessonId);

        if (ofLesson) ofLesson.push(enrollment);
        else byLesson.set(lessonId, [enrollment]);
    }

    return Promise.all(
        lessons.map(async (lesson): Promise<MemberLesson> => {
            const ofLesson = byLesson.get(lesson.id) ?? [];
            const mine =
                ofLesson.find(
                    (enrollment) => toId(enrollment.user) === user.id,
                ) ?? null;

            // Spots follow countTakenSpots: occupying enrollments, plus waitlisted members whose
            // free spot is being held for them.
            const taken = ofLesson.filter(
                (enrollment) =>
                    isOccupyingStatus(enrollment.status) ||
                    (enrollment.status === "waitlisted" &&
                        Boolean(enrollment.waitlistNotifiedAt)),
            ).length;
            const freeSpots =
                typeof lesson.spots === "number"
                    ? Math.max(0, lesson.spots - taken)
                    : null;
            const waitlistCount = ofLesson.filter(
                (enrollment) => enrollment.status === "waitlisted",
            ).length;

            const waiting = ofLesson
                .filter((enrollment) => enrollment.status === "waitlisted")
                .sort((a, b) => {
                    const byDate = (a.waitlistedAt ?? "").localeCompare(
                        b.waitlistedAt ?? "",
                    );

                    return byDate !== 0 ? byDate : a.id - b.id;
                });
            const place = waiting.findIndex(
                (enrollment) => toId(enrollment.user) === user.id,
            );

            const credit = creditOf
                ? await creditOf({
                      type: lesson.type,
                      startDate: lesson.startDate,
                  })
                : null;

            const state = getBookingState({
                lesson: {
                    type: lesson.type,
                    status: lesson.status,
                    startDate: lesson.startDate,
                    endDate: lesson.endDate,
                } as Pick<Lesson, "type" | "status" | "startDate" | "endDate">,
                enrollment: mine
                    ? {
                          status: mine.status,
                          attendance: mine.attendance,
                          waitlistNotifiedAt: mine.waitlistNotifiedAt,
                          cancelledAt: mine.cancelledAt,
                      }
                    : null,
                freeSpots,
                credit,
                isOwnLesson:
                    Array.isArray(lesson.coaches) &&
                    lesson.coaches.some((coach) => toId(coach) === user.id),
                now,
            });

            return {
                id: lesson.id,
                title: lesson.title ?? "",
                type: lesson.type,
                startDate: lesson.startDate,
                endDate: lesson.endDate,
                coaches: memberLessonCoaches(lesson.coaches),
                image: asMedia(lesson.image),
                spots: lesson.spots ?? null,
                freeSpots,
                waitlistCount,
                waitlistPlace: place >= 0 ? place + 1 : null,
                cancelReason: lesson.cancelReason ?? null,
                hasSpot: isOccupyingStatus(mine?.status),
                state,
                credit,
            };
        }),
    );
};

/**
 * The lessons a member sees between two moments (both included): every open or cancelled lesson
 * of a type they can book themselves, plus every lesson they are enrolled in, whatever its type
 * or status. Someone else's personal training and closed lessons never appear; a cancelled
 * lesson the member was booked in does (cancelling a lesson leaves the enrollments alone).
 */
export const getMemberLessons = async (
    context: MemberZoneContext,
    user: User,
    { from, to }: { from: Date; to: Date },
): Promise<MemberLesson[]> => {
    const { payload, req } = context;

    // The lessons the member is enrolled in, whatever their type or status. A cancelled
    // booking doesn't count: that lesson only shows when it is open (or cancelled) anyway.
    const { docs: mine } = await payload.find({
        collection: "lesson-enrollments",
        where: {
            and: [
                { user: { equals: user.id } },
                { status: { not_equals: "cancelled" } },
            ],
        },
        select: { lesson: true },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
    });
    const enrolledLessonIds = mine.flatMap((enrollment) => {
        const lessonId = toId(enrollment.lesson);

        return lessonId === undefined ? [] : [lessonId];
    });

    // Open or cancelled lessons members book themselves; the enrolled lesson ids complete it.
    const bookable: Where = {
        and: [
            { status: { in: ["open", "cancelled"] } },
            { type: { in: [...MEMBER_BOOKABLE_TYPES] } },
        ],
    };

    const { docs } = await payload.find({
        collection: "lessons",
        where: {
            and: [
                { startDate: { greater_than_equal: from.toISOString() } },
                { startDate: { less_than_equal: to.toISOString() } },
                {
                    or: enrolledLessonIds.length
                        ? [bookable, { id: { in: enrolledLessonIds } }]
                        : [bookable],
                },
            ],
        },
        sort: "startDate",
        depth: 2,
        select: memberLessonSelect as SelectType,
        populate: memberLessonPopulate,
        pagination: false,
        overrideAccess: true,
        req,
    });

    return buildMemberLessons(context, user, docs as unknown as LessonDoc[]);
};

/**
 * One lesson for one member, whatever its type or status: the state says "closed" when they
 * can't book it. Null when there is no such lesson, or when it has no start date.
 */
export const getMemberLesson = cache(
    async (
        context: MemberZoneContext,
        user: User,
        lessonId: number,
    ): Promise<MemberLesson | null> => {
        const { payload, req } = context;
        const lesson = await payload
            .findByID({
                collection: "lessons",
                id: lessonId,
                depth: 2,
                select: memberLessonSelect as SelectType,
                populate: memberLessonPopulate,
                overrideAccess: true,
                req,
            })
            .catch(() => null);

        if (!lesson || !lesson.startDate) return null;

        const [memberLesson] = await buildMemberLessons(context, user, [
            lesson as unknown as LessonDoc,
        ]);

        return memberLesson ?? null;
    },
);

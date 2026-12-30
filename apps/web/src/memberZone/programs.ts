/**
 * Programs for one member, server only: the one they are in, with its progress, the ones that
 * still have to start, and one program for its detail page.
 */
import { OCCUPYING_STATUSES } from "@/collections/LessonEnrollments/waitlist";
import { daysBetween } from "@/memberZone/calendar";
import { asMedia, type MemberZoneContext } from "@/memberZone/lessons";
import type { Media, Program, User } from "@/payload-types";
import { isFollowed, isMemberBookable } from "@/utilities/bookingRules";
import { convertLexicalToPlaintext } from "@payloadcms/richtext-lexical/plaintext";
import { cache } from "react";
import type { SelectType, Where } from "payload";

/** A program as the cards show it. */
export type MemberProgram = {
    id: number;
    title: string;
    startDate: string;
    endDate: string;
    image: Media | null;
    /** The description without its markup. */
    description: string;
    /** How many weeks the program lasts, a started week included. */
    weeks: number;
};

type FinalEvent = { id: number; title: string; startsAt: string };

/** How far the member is in a program they take part in. */
type Participation = {
    /** 1-based; null while the program hasn't started. */
    week: number | null;
    /** The program's lessons so far, and how many the member followed. */
    lessons: { followed: number; total: number };
};

/** The member's own program with how far they are. */
export type MemberProgramProgress = MemberProgram &
    Participation & { finalEvent: FinalEvent | null };

/** One program with what only its detail page shows. */
export type MemberProgramDetail = MemberProgram & {
    /** The description with its markup. */
    richDescription: Program["description"];
    finalEvent: FinalEvent | null;
    isOver: boolean;
    /** Null when the member isn't in the program. */
    participation: Participation | null;
};

const programSelect = {
    title: true,
    startDate: true,
    endDate: true,
    bannerImage: true,
    description: true,
} as const;

type ProgramDoc = Pick<Program, "id" | keyof typeof programSelect>;

/** Which week of a period a day falls in: the first seven days are week 1. */
const weekNumber = (start: string, day: string | Date): number =>
    Math.max(
        1,
        Math.floor(daysBetween(new Date(start), new Date(day)) / 7) + 1,
    );

const toMemberProgram = (program: ProgramDoc): MemberProgram => ({
    id: program.id,
    title: program.title,
    startDate: program.startDate,
    endDate: program.endDate,
    image: asMedia(program.bannerImage),
    description: convertLexicalToPlaintext({ data: program.description })
        .replace(/\s+/g, " ")
        .trim(),
    weeks: weekNumber(program.startDate, program.endDate),
});

/** Whether the last day of the program is still to come, or today. */
const isRunning = (program: Pick<Program, "endDate">, now: Date): boolean =>
    daysBetween(now, new Date(program.endDate)) >= 0;

/** The final event of a program read with depth 1; an unpublished one stays hidden. */
const finalEventOf = ({
    finalEvent,
}: Pick<Program, "finalEvent">): FinalEvent | null =>
    typeof finalEvent === "object" && finalEvent?._status === "published"
        ? {
              id: finalEvent.id,
              title: finalEvent.title,
              startsAt: finalEvent.startsAt,
          }
        : null;

/** A coach may leave an enrollment on `enrolled` after the start, so that counts too. */
const TAKING_PART: Where = { status: { in: ["active", "enrolled"] } };

/** How many lessons of a program are over, and how many of those the member followed. */
const programLessons = async (
    { payload, req }: MemberZoneContext,
    user: User,
    programId: number,
    now: Date,
): Promise<Participation["lessons"]> => {
    const { docs: lessons } = await payload.find({
        collection: "lessons",
        where: {
            and: [
                { program: { equals: programId } },
                { status: { not_equals: "cancelled" } },
                { startDate: { less_than: now.toISOString() } },
            ],
        },
        select: { type: true, status: true, startDate: true, endDate: true },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
    });

    if (lessons.length === 0) return { followed: 0, total: 0 };

    const { docs: enrollments } = await payload.find({
        collection: "lesson-enrollments",
        where: {
            and: [
                { user: { equals: user.id } },
                { lesson: { in: lessons.map((lesson) => lesson.id) } },
                { status: { in: [...OCCUPYING_STATUSES] } },
            ],
        },
        select: { lesson: true, status: true, attendance: true },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
    });
    const enrollmentOf = new Map(
        enrollments.map((enrollment) => [enrollment.lesson, enrollment]),
    );
    // Someone else's personal training isn't a lesson this member could have followed.
    const past = lessons.filter(
        (lesson) =>
            new Date(lesson.endDate ?? lesson.startDate ?? now) <= now &&
            (isMemberBookable(lesson.type) || enrollmentOf.has(lesson.id)),
    );

    return {
        followed: past.filter((lesson) => {
            const enrollment = enrollmentOf.get(lesson.id);

            return enrollment ? isFollowed(enrollment, lesson, now) : false;
        }).length,
        total: past.length,
    };
};

const participationIn = async (
    context: MemberZoneContext,
    user: User,
    program: Pick<Program, "id" | "startDate">,
    now: Date,
): Promise<Participation> => {
    const hasStarted = daysBetween(new Date(program.startDate), now) >= 0;

    return {
        week: hasStarted ? weekNumber(program.startDate, now) : null,
        lessons: await programLessons(context, user, program.id, now),
    };
};

/**
 * The program the member is in that hasn't ended, or null; the one that started first when there
 * are more.
 */
export const getMyProgram = cache(
    async (
        context: MemberZoneContext,
        user: User,
    ): Promise<MemberProgramProgress | null> => {
        const { payload, req } = context;
        const now = new Date();
        const { docs: enrollments } = await payload.find({
            collection: "program-enrollments",
            where: { and: [{ user: { equals: user.id } }, TAKING_PART] },
            select: { program: true },
            depth: 0,
            pagination: false,
            overrideAccess: true,
            req,
        });

        if (enrollments.length === 0) return null;

        const { docs } = await payload.find({
            collection: "programs",
            where: {
                id: { in: enrollments.map(({ program }) => program) },
            },
            select: { ...programSelect, finalEvent: true } as SelectType,
            sort: "startDate",
            depth: 1,
            pagination: false,
            overrideAccess: true,
            req,
        });
        const program = (docs as unknown as Program[]).find((doc) =>
            isRunning(doc, now),
        );

        if (!program) return null;

        return {
            ...toMemberProgram(program),
            ...(await participationIn(context, user, program, now)),
            finalEvent: finalEventOf(program),
        };
    },
);

/** The programs that still have to start, soonest first; `limit` 0 gives all of them. */
export const getUpcomingPrograms = async (
    { payload, req }: MemberZoneContext,
    { limit = 0 }: { limit?: number } = {},
): Promise<MemberProgram[]> => {
    const { docs } = await payload.find({
        collection: "programs",
        where: { startDate: { greater_than: new Date().toISOString() } },
        select: programSelect as SelectType,
        sort: "startDate",
        limit,
        pagination: false,
        depth: 1,
        overrideAccess: true,
        req,
    });

    return (docs as unknown as ProgramDoc[]).map(toMemberProgram);
};

/** One program, also when it is over; null when there is none. */
export const getMemberProgram = cache(
    async (
        context: MemberZoneContext,
        user: User,
        programId: number,
    ): Promise<MemberProgramDetail | null> => {
        const { payload, req } = context;
        const now = new Date();
        const [{ docs }, { totalDocs: enrollments }] = await Promise.all([
            payload.find({
                collection: "programs",
                where: { id: { equals: programId } },
                select: { ...programSelect, finalEvent: true } as SelectType,
                depth: 1,
                limit: 1,
                pagination: false,
                overrideAccess: true,
                req,
            }),
            payload.count({
                collection: "program-enrollments",
                where: {
                    and: [
                        { user: { equals: user.id } },
                        { program: { equals: programId } },
                        TAKING_PART,
                    ],
                },
                overrideAccess: true,
                req,
            }),
        ]);
        const program = docs[0] as unknown as Program | undefined;

        if (!program) return null;

        return {
            ...toMemberProgram(program),
            richDescription: program.description,
            finalEvent: finalEventOf(program),
            isOver: !isRunning(program, now),
            participation:
                enrollments > 0
                    ? await participationIn(context, user, program, now)
                    : null,
        };
    },
);

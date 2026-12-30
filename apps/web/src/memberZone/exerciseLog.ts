import { isOccupyingStatus } from "@/collections/LessonEnrollments/waitlist";
import type { MemberZoneContext } from "@/memberZone/lessons";
import {
    buildTrackingWorkoutBlocks,
    mergeTrackingWorkoutBlocks,
} from "@/utilities/lessonExerciseTracking";
import { lockRow } from "@/utilities/lockRow";
import type { LessonExerciseTracking, User } from "@/payload-types";
import {
    commitTransaction,
    createLocalReq,
    initTransaction,
    killTransaction,
    type Payload,
    type PayloadRequest,
} from "payload";
import { z } from "zod";

export type ExerciseLogFields = {
    sets: number | null;
    reps: string | null;
    notes: string | null;
};

export type ExerciseLogEntry = {
    blockId: string;
    exerciseId: string;
    completed: boolean;
    fields?: ExerciseLogFields;
};

export type SaveExerciseLogFailure =
    | "invalidInput"
    | "lessonNotFound"
    | "lessonCancelled"
    | "notEnrolled"
    | "notStarted"
    | "unknownExercise";

export type SaveExerciseLogResult =
    | { ok: true }
    | { ok: false; reason: SaveExerciseLogFailure };

const nullIfEmpty = (maxLength: number) =>
    z
        .string()
        .trim()
        .max(maxLength)
        .nullable()
        .transform((value) => (value === null || value === "" ? null : value));

const entrySchema = z.object({
    blockId: z.string().trim().min(1).max(100),
    exerciseId: z.string().trim().min(1).max(100),
    completed: z.boolean(),
    fields: z
        .object({
            sets: z.number().int().min(0).max(999).nullable(),
            reps: nullIfEmpty(50),
            notes: nullIfEmpty(1000),
        })
        .optional(),
});

const lessonIdSchema = z.number().int().positive().max(2_147_483_647);

type TrackingBlock = NonNullable<
    LessonExerciseTracking["workoutBlocks"]
>[number];
type TrackingExercise = NonNullable<TrackingBlock["exercises"]>[number];

const isUniqueViolation = (error: unknown): boolean => {
    let current: unknown = error;

    for (let depth = 0; current && depth < 5; depth++) {
        const record = current as { code?: unknown; cause?: unknown };

        if (record.code === "23505") return true;

        current = record.cause;
    }

    return false;
};

const hasExercise = (
    blocks: readonly TrackingBlock[],
    blockId: string,
    exerciseId: string,
): boolean =>
    blocks.some(
        (block) =>
            block.lessonBlockId === blockId &&
            (block.exercises ?? []).some(
                (exercise) => exercise.lessonExerciseId === exerciseId,
            ),
    );

const findTrackingId = async (
    payload: Payload,
    req: PayloadRequest,
    userId: number,
    lessonId: number,
): Promise<number | undefined> => {
    const { docs } = await payload.find({
        collection: "lesson-exercise-tracking",
        where: {
            and: [
                { user: { equals: userId } },
                { lesson: { equals: lessonId } },
            ],
        },
        limit: 1,
        depth: 0,
        select: { user: true },
        overrideAccess: true,
        req,
    });

    return docs[0]?.id;
};

/**
 * Server only: saves one tick or one exercise's fields in this member's own lesson log. The
 * lesson, enrollment and log checks run on the server; the log is locked and re-read inside a
 * transaction so quick successive saves never overwrite each other.
 */
export const saveMemberExerciseLog = async (
    context: MemberZoneContext,
    user: User,
    lessonId: number,
    entry: ExerciseLogEntry,
    now = new Date(),
): Promise<SaveExerciseLogResult> => {
    const { payload } = context;

    if (!lessonIdSchema.safeParse(lessonId).success) {
        return { ok: false, reason: "invalidInput" };
    }

    const parsedEntry = entrySchema.safeParse(entry);

    if (!parsedEntry.success) {
        return { ok: false, reason: "invalidInput" };
    }

    const parsed = parsedEntry.data;
    const req = await createLocalReq({ user }, payload);
    const lesson = await payload
        .findByID({
            collection: "lessons",
            id: lessonId,
            depth: 0,
            select: { status: true, startDate: true, workoutBlocks: true },
            overrideAccess: true,
            req,
        })
        .catch(() => null);

    if (!lesson) return { ok: false, reason: "lessonNotFound" };
    if (lesson.status === "cancelled") {
        return { ok: false, reason: "lessonCancelled" };
    }

    const { docs: enrollments } = await payload.find({
        collection: "lesson-enrollments",
        where: {
            and: [
                { user: { equals: user.id } },
                { lesson: { equals: lessonId } },
            ],
        },
        limit: 1,
        depth: 0,
        select: { status: true, attendance: true },
        overrideAccess: true,
        req,
    });
    const enrollment = enrollments[0];

    if (
        !isOccupyingStatus(enrollment?.status) ||
        enrollment?.attendance === "absent"
    ) {
        return { ok: false, reason: "notEnrolled" };
    }

    const started =
        typeof lesson.startDate === "string" &&
        new Date(lesson.startDate).getTime() <= now.getTime();

    if (!started) return { ok: false, reason: "notStarted" };

    const builtBlocks = buildTrackingWorkoutBlocks(lesson.workoutBlocks);
    const targetInLesson = builtBlocks.some(
        (block) =>
            block.lessonBlockId === parsed.blockId &&
            block.exercises.some(
                (exercise) => exercise.lessonExerciseId === parsed.exerciseId,
            ),
    );

    if (!targetInLesson) return { ok: false, reason: "unknownExercise" };

    let trackingId = await findTrackingId(payload, req, user.id, lessonId);

    if (trackingId === undefined) {
        try {
            const created = await payload.create({
                collection: "lesson-exercise-tracking",
                data: {
                    user: user.id,
                    lesson: lessonId,
                    workoutBlocks: builtBlocks,
                },
                depth: 0,
                overrideAccess: true,
                req,
            });
            trackingId = created.id;
        } catch (error) {
            if (!isUniqueViolation(error)) throw error;

            trackingId = await findTrackingId(payload, req, user.id, lessonId);

            if (trackingId === undefined) throw error;
        }
    }

    const shouldCommit = await initTransaction(req);

    try {
        await lockRow({ payload, req }, "lesson_exercise_tracking", trackingId);

        const tracking = await payload.findByID({
            collection: "lesson-exercise-tracking",
            id: trackingId,
            depth: 0,
            select: { user: true, lesson: true, workoutBlocks: true },
            overrideAccess: true,
            req,
        });

        let blocks: TrackingBlock[] = Array.isArray(tracking.workoutBlocks)
            ? tracking.workoutBlocks
            : [];

        if (!hasExercise(blocks, parsed.blockId, parsed.exerciseId)) {
            blocks = mergeTrackingWorkoutBlocks(
                builtBlocks,
                blocks,
            ) as TrackingBlock[];
        }

        if (!hasExercise(blocks, parsed.blockId, parsed.exerciseId)) {
            throw new Error("The exercise is missing from the merged workout");
        }

        const nextBlocks = blocks.map((block) => {
            if (block.lessonBlockId !== parsed.blockId) return block;

            const exercises = Array.isArray(block.exercises)
                ? block.exercises
                : [];

            return {
                ...block,
                exercises: exercises.map((exercise): TrackingExercise => {
                    if (exercise.lessonExerciseId !== parsed.exerciseId) {
                        return exercise;
                    }

                    return {
                        ...exercise,
                        completed: parsed.completed,
                        ...(parsed.fields
                            ? {
                                  sets: parsed.fields.sets,
                                  reps: parsed.fields.reps,
                                  notes: parsed.fields.notes,
                              }
                            : {}),
                    };
                }),
            };
        });

        await payload.update({
            collection: "lesson-exercise-tracking",
            id: trackingId,
            data: {
                workoutBlocks: nextBlocks,
                lastLoggedAt: now.toISOString(),
            },
            depth: 0,
            overrideAccess: true,
            req,
        });

        if (shouldCommit) await commitTransaction(req);

        return { ok: true };
    } catch (error) {
        await killTransaction(req);
        throw error;
    }
};

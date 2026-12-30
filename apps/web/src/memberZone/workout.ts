import { isOccupyingStatus } from "@/collections/LessonEnrollments/waitlist";
import type { MemberZoneContext } from "@/memberZone/lessons";
import {
    buildTrackingWorkoutBlocks,
    mergeTrackingWorkoutBlocks,
} from "@/utilities/lessonExerciseTracking";
import type { Lesson, User } from "@/payload-types";
import { cache } from "react";

export type TimerMode = NonNullable<
    NonNullable<Lesson["workoutBlocks"]>[number]["timerMode"]
>;

export type WorkoutExercise = {
    /** `lessonExerciseId` in the exercise log. */
    id: string;
    name: string;
    description: string | null;
    completed: boolean;
    sets: number | null;
    reps: string | null;
    notes: string | null;
};

export type WorkoutBlock = {
    /** `lessonBlockId` in the exercise log. */
    id: string;
    name: string;
    description: string | null;
    timerMode: TimerMode | null;
    duration: number | null;
    exercises: WorkoutExercise[];
};

export type MemberWorkout = {
    /** The lesson has started and the member has a spot: they can tick off and fill in. */
    canLog: boolean;
    blocks: WorkoutBlock[];
    done: number;
    total: number;
};

/** Server only: the workout of a lesson with this member's own log. */
export const getMemberWorkout = cache(
    async (
        context: MemberZoneContext,
        user: User,
        lessonId: number,
    ): Promise<MemberWorkout> => {
        const { payload, req } = context;
        const lesson = await payload
            .findByID({
                collection: "lessons",
                id: lessonId,
                depth: 0,
                select: {
                    status: true,
                    startDate: true,
                    workoutBlocks: true,
                },
                overrideAccess: true,
                req,
            })
            .catch(() => null);

        if (!lesson) {
            return { canLog: false, blocks: [], done: 0, total: 0 };
        }

        const [enrollments, logs] = await Promise.all([
            payload.find({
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
            }),
            payload.find({
                collection: "lesson-exercise-tracking",
                where: {
                    and: [
                        { user: { equals: user.id } },
                        { lesson: { equals: lessonId } },
                    ],
                },
                limit: 1,
                depth: 0,
                select: { workoutBlocks: true },
                overrideAccess: true,
                req,
            }),
        ]);

        const enrollment = enrollments.docs[0];
        const log = logs.docs[0];
        const hasSpot = isOccupyingStatus(enrollment?.status);
        const started =
            typeof lesson.startDate === "string" &&
            new Date(lesson.startDate).getTime() <= Date.now();
        const canLog =
            lesson.status !== "cancelled" &&
            started &&
            hasSpot &&
            enrollment?.attendance !== "absent";
        const showLog = canLog || hasSpot;

        const builtBlocks = buildTrackingWorkoutBlocks(lesson.workoutBlocks);
        const mergedBlocks = showLog
            ? mergeTrackingWorkoutBlocks(builtBlocks, log?.workoutBlocks)
            : builtBlocks;
        const lessonBlocks = Array.isArray(lesson.workoutBlocks)
            ? lesson.workoutBlocks.filter((block) => Boolean(block?.name))
            : [];

        let done = 0;
        let total = 0;
        const blocks: WorkoutBlock[] = mergedBlocks.map((block, index) => ({
            id: block.lessonBlockId,
            name: block.workoutName,
            description: block.workoutDescription ?? null,
            timerMode: lessonBlocks[index]?.timerMode ?? null,
            duration: block.duration ?? null,
            exercises: block.exercises.map((exercise) => {
                const completed = Boolean(exercise.completed);
                total += 1;
                if (completed) done += 1;

                return {
                    id: exercise.lessonExerciseId,
                    name: exercise.exerciseName,
                    description: exercise.exerciseDescription ?? null,
                    completed,
                    sets:
                        typeof exercise.sets === "number"
                            ? exercise.sets
                            : null,
                    reps: exercise.reps ?? null,
                    notes: exercise.notes ?? null,
                };
            }),
        }));

        return { canLog, blocks, done, total };
    },
);

"use client";

import { useTranslations } from "next-intl";
import React, { useState } from "react";

import type { MemberWorkout } from "@/memberZone/workout";
import { Card } from "../Page";
import { ExerciseLogRow } from "./ExerciseLogRow";
import type { ExerciseState } from "./ExerciseLogRow";
import type { ExerciseLogValues } from "./ExerciseLogSummary";
import { WorkoutLogBlockHeader } from "./WorkoutLogBlockHeader";

const exerciseStateKey = (blockId: string, exerciseId: string) =>
    `${blockId}\u0000${exerciseId}`;

const initialStates = (workout: MemberWorkout) => {
    const states: Record<string, ExerciseState> = {};

    for (const block of workout.blocks) {
        for (const exercise of block.exercises) {
            states[exerciseStateKey(block.id, exercise.id)] = {
                completed: exercise.completed,
                sets: exercise.sets,
                reps: exercise.reps,
                notes: exercise.notes,
            };
        }
    }

    return states;
};

/** The workout from the start of the lesson: tick off, fill in and save with this member's log. */
export function WorkoutLogInteractive({
    lessonId,
    workout,
}: {
    lessonId: number;
    workout: MemberWorkout;
}) {
    const t = useTranslations("lessons");
    const [states, setStates] = useState<Record<string, ExerciseState>>(() =>
        initialStates(workout),
    );

    const done = workout.blocks.reduce(
        (count, block) =>
            count +
            block.exercises.filter((exercise) => {
                const state = states[exerciseStateKey(block.id, exercise.id)];

                return state ? state.completed : exercise.completed;
            }).length,
        0,
    );

    const setCompleted = (key: string, completed: boolean) => {
        setStates((previous) => {
            const current = previous[key];

            if (!current) return previous;

            return { ...previous, [key]: { ...current, completed } };
        });
    };

    const setFields = (key: string, fields: ExerciseLogValues) => {
        setStates((previous) => {
            const current = previous[key];

            if (!current) return previous;

            return { ...previous, [key]: { ...current, ...fields } };
        });
    };

    return (
        <Card
            id="workout"
            title={t("workout.title")}
            aside={
                workout.total > 0 ? (
                    <p
                        role="status"
                        className="m-0 type-app-meta text-text-muted"
                    >
                        {t("workout.logged", {
                            done: String(done),
                            total: String(workout.total),
                        })}
                    </p>
                ) : undefined
            }
        >
            {workout.blocks.length === 0 ? (
                <p className="m-0 type-body text-text-body">
                    {t("workout.empty")}
                </p>
            ) : (
                workout.blocks.map((block, index) => {
                    const timer =
                        block.timerMode && block.timerMode !== "countdown"
                            ? t(`workout.timer.${block.timerMode}`)
                            : null;
                    const minutes =
                        block.duration !== null
                            ? t("workout.minutes", {
                                  count: String(block.duration),
                              })
                            : null;
                    const timeLabel =
                        [timer, minutes].filter(Boolean).join(" · ") || null;

                    return (
                        <div
                            key={block.id}
                            className="flex flex-col gap-space-8"
                        >
                            <WorkoutLogBlockHeader
                                eyebrow={t("workout.block", {
                                    number: String(index + 1),
                                })}
                                name={block.name}
                                description={block.description}
                                timeLabel={timeLabel}
                            />
                            {block.exercises.length > 0 && (
                                <ul className="m-0 flex list-none flex-col p-0">
                                    {block.exercises.map((exercise) => {
                                        const key = exerciseStateKey(
                                            block.id,
                                            exercise.id,
                                        );
                                        const saved = states[key] ?? {
                                            completed: exercise.completed,
                                            sets: exercise.sets,
                                            reps: exercise.reps,
                                            notes: exercise.notes,
                                        };

                                        return (
                                            <ExerciseLogRow
                                                key={key}
                                                lessonId={lessonId}
                                                blockId={block.id}
                                                exercise={exercise}
                                                saved={saved}
                                                onCompletedChange={(
                                                    completed,
                                                ) =>
                                                    setCompleted(key, completed)
                                                }
                                                onFieldsSaved={(fields) =>
                                                    setFields(key, fields)
                                                }
                                            />
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    );
                })
            )}
        </Card>
    );
}

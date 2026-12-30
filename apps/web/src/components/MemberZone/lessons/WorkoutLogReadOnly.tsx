import { useTranslations } from "next-intl";

import type { MemberWorkout } from "@/memberZone/workout";
import { Card } from "../Page";
import { formatExerciseSummary } from "./ExerciseLogSummary";
import { WorkoutLogBlockHeader } from "./WorkoutLogBlockHeader";

/** The workout before the start or without a spot: read only, name and description. */
export function WorkoutLogReadOnly({ workout }: { workout: MemberWorkout }) {
    const t = useTranslations("lessons");

    return (
        <Card id="workout" title={t("workout.title")}>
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
                                        const summary = formatExerciseSummary({
                                            sets: exercise.sets,
                                            reps: exercise.reps,
                                            notes: exercise.notes,
                                            setsLabel: t("workout.sets"),
                                        });
                                        const secondLine =
                                            summary ?? exercise.description;

                                        return (
                                            <li
                                                key={exercise.id}
                                                className="flex items-start gap-3 border-t border-line py-2.5"
                                            >
                                                <div className="min-w-0">
                                                    <span className="block type-app-row-title text-text-strong">
                                                        {exercise.name}
                                                    </span>
                                                    {secondLine && (
                                                        <span className="block type-app-meta text-text-muted">
                                                            {secondLine}
                                                        </span>
                                                    )}
                                                </div>
                                            </li>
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

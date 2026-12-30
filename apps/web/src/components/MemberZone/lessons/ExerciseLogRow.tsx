"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import React, { useId, useRef, useState } from "react";

import { saveExerciseLog } from "@/actions/ExerciseLogActions";
import type { WorkoutExercise } from "@/memberZone/workout";
import { cn } from "@/utilities/ui";
import { focusRing, buttonClasses } from "../styles";
import {
    formatExerciseSummary,
    type ExerciseLogValues,
} from "./ExerciseLogSummary";

export type ExerciseState = ExerciseLogValues & { completed: boolean };

const inputClasses = cn(
    "box-border h-13 w-full rounded-card border border-control-border bg-surface-field px-space-16 type-app-input text-text-strong placeholder:text-text-muted",
    focusRing,
);

const textareaClasses = cn(
    "box-border block w-full resize-none rounded-card border border-control-border bg-surface-field px-space-16 py-3 type-app-input text-text-strong placeholder:text-text-muted",
    focusRing,
);

export function ExerciseLogRow({
    lessonId,
    blockId,
    exercise,
    saved,
    onCompletedChange,
    onFieldsSaved,
}: {
    lessonId: number;
    blockId: string;
    exercise: WorkoutExercise;
    saved: ExerciseState;
    onCompletedChange: (completed: boolean) => void;
    onFieldsSaved: (fields: ExerciseLogValues) => void;
}) {
    const t = useTranslations("lessons");
    const setsId = useId();
    const repsId = useId();
    const notesId = useId();
    const [setsDraft, setSetsDraft] = useState(
        saved.sets === null ? "" : String(saved.sets),
    );
    const [repsDraft, setRepsDraft] = useState(saved.reps ?? "");
    const [notesDraft, setNotesDraft] = useState(saved.notes ?? "");
    const [tickError, setTickError] = useState<string | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const revision = useRef(0);
    // What the server last confirmed: a failed save goes back to this, not to an earlier tap that
    // may have failed too.
    const confirmed = useRef(saved.completed);

    const summary = formatExerciseSummary({
        sets: saved.sets,
        reps: saved.reps,
        notes: saved.notes,
        setsLabel: t("workout.sets"),
    });
    const secondLine = summary ?? exercise.description;

    const handleToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
        const completed = event.target.checked;
        const currentRevision = ++revision.current;

        setTickError(null);
        onCompletedChange(completed);

        void (async () => {
            try {
                const result = await saveExerciseLog(lessonId, {
                    blockId,
                    exerciseId: exercise.id,
                    completed,
                });

                if (result.ok) {
                    confirmed.current = completed;
                } else if (revision.current === currentRevision) {
                    onCompletedChange(confirmed.current);
                    setTickError(t("workout.saveFailed"));
                }
            } catch {
                if (revision.current === currentRevision) {
                    onCompletedChange(confirmed.current);
                    setTickError(t("workout.saveFailed"));
                }
            }
        })();
    };

    const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (saving) return;

        setTickError(null);
        setSaveError(null);

        // The field only takes digits, three at most.
        const sets = setsDraft === "" ? null : Number(setsDraft);

        const reps = repsDraft.trim() === "" ? null : repsDraft.trim();
        const notes = notesDraft.trim() === "" ? null : notesDraft.trim();
        const currentRevision = ++revision.current;

        setSaving(true);
        onCompletedChange(true);

        void (async () => {
            try {
                const result = await saveExerciseLog(lessonId, {
                    blockId,
                    exerciseId: exercise.id,
                    completed: true,
                    fields: { sets, reps, notes },
                });

                if (!result.ok) {
                    if (revision.current === currentRevision) {
                        onCompletedChange(confirmed.current);
                    }

                    setSaveError(t("workout.saveFailed"));
                    setSaving(false);
                    return;
                }

                confirmed.current = true;
                onFieldsSaved({ sets, reps, notes });
                setSetsDraft(sets === null ? "" : String(sets));
                setRepsDraft(reps ?? "");
                setNotesDraft(notes ?? "");
                setSaving(false);
            } catch {
                if (revision.current === currentRevision) {
                    onCompletedChange(confirmed.current);
                }

                setSaveError(t("workout.saveFailed"));
                setSaving(false);
            }
        })();
    };

    return (
        <li className="border-t border-line">
            <div className="flex items-start gap-3 py-2.5">
                <label className="flex size-11 flex-none cursor-pointer items-center justify-center">
                    <input
                        type="checkbox"
                        checked={saved.completed}
                        onChange={handleToggle}
                        aria-label={t("workout.done", { name: exercise.name })}
                        className={cn(
                            "m-0 size-6 cursor-pointer accent-surface-inverse",
                            focusRing,
                        )}
                    />
                </label>
                <div className="min-w-0 flex-1">
                    <details className="group">
                        <summary
                            className={cn(
                                "flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden",
                                focusRing,
                            )}
                        >
                            <span className="min-w-0">
                                <span className="block type-app-row-title text-text-strong">
                                    {exercise.name}
                                </span>
                                {secondLine && (
                                    <span className="block type-app-meta text-text-muted">
                                        {secondLine}
                                    </span>
                                )}
                            </span>
                            <ChevronDown
                                size={18}
                                strokeWidth={1.75}
                                aria-hidden
                                className="flex-none text-text-muted transition-transform group-open:rotate-180"
                            />
                        </summary>
                        <form
                            onSubmit={handleSave}
                            noValidate
                            className="grid grid-cols-2 gap-3 pt-3 pb-2"
                        >
                            <div className="flex flex-col gap-space-8">
                                <label
                                    htmlFor={setsId}
                                    className="type-button text-text-strong"
                                >
                                    {t("workout.sets")}
                                </label>
                                <input
                                    id={setsId}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={3}
                                    autoComplete="off"
                                    value={setsDraft}
                                    onChange={(event) =>
                                        setSetsDraft(
                                            event.target.value.replace(
                                                /\D/g,
                                                "",
                                            ),
                                        )
                                    }
                                    className={inputClasses}
                                />
                            </div>
                            <div className="flex flex-col gap-space-8">
                                <label
                                    htmlFor={repsId}
                                    className="type-button text-text-strong"
                                >
                                    {t("workout.reps")}
                                </label>
                                <input
                                    id={repsId}
                                    type="text"
                                    maxLength={50}
                                    autoComplete="off"
                                    value={repsDraft}
                                    onChange={(event) =>
                                        setRepsDraft(event.target.value)
                                    }
                                    className={inputClasses}
                                />
                            </div>
                            <div className="col-span-2 flex flex-col gap-space-8">
                                <label
                                    htmlFor={notesId}
                                    className="type-button text-text-strong"
                                >
                                    {t("workout.notes")}
                                </label>
                                <textarea
                                    id={notesId}
                                    rows={2}
                                    maxLength={1000}
                                    value={notesDraft}
                                    onChange={(event) =>
                                        setNotesDraft(event.target.value)
                                    }
                                    className={textareaClasses}
                                />
                            </div>
                            <div className="col-span-2 flex flex-col items-start gap-2 max-md:w-full max-md:items-stretch">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    aria-busy={saving}
                                    className={cn(
                                        buttonClasses("ink"),
                                        "max-md:w-full",
                                    )}
                                >
                                    {saving
                                        ? t("workout.saving")
                                        : t("workout.save")}
                                </button>
                                {saveError && (
                                    <p
                                        role="alert"
                                        className="m-0 type-app-meta text-text-strong"
                                    >
                                        {saveError}
                                    </p>
                                )}
                            </div>
                        </form>
                    </details>
                    {tickError && (
                        <p
                            role="alert"
                            className="m-0 pb-1 type-app-meta text-text-strong"
                        >
                            {tickError}
                        </p>
                    )}
                </div>
            </div>
        </li>
    );
}

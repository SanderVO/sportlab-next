export type ExerciseLogValues = {
    sets: number | null;
    reps: string | null;
    notes: string | null;
};

/**
 * The second line of an exercise row: what was logged, or null when nothing is filled in yet.
 * "4 × 5 · 60 kg, ging goed", "5", "4 sets", or the notes alone.
 */
export const formatExerciseSummary = ({
    sets,
    reps,
    notes,
    setsLabel,
}: ExerciseLogValues & { setsLabel: string }): string | null => {
    const repsText = reps?.trim() ? reps.trim() : null;
    const notesText = notes?.trim() ? notes.trim() : null;
    const amount =
        sets !== null && repsText !== null
            ? `${sets} × ${repsText}`
            : repsText !== null
              ? repsText
              : sets !== null
                ? `${sets} ${setsLabel}`
                : null;
    const parts = [amount, notesText].filter(
        (part): part is string => part !== null,
    );

    return parts.length > 0 ? parts.join(" · ") : null;
};

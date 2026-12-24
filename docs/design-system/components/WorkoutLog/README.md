# WorkoutLog

The workout of a lesson: something to read beforehand, and a list to tick off and fill in from the start of the lesson.

**Consumer provides:** the lesson's `workoutBlocks` (name, `timerMode`, `duration`, `exercises`) and this member's `lesson-exercise-tracking` (`sets`, `reps`, `notes`, `completed` per exercise).

- **Shape:** `.app-card` with "Workout", then per block an eyebrow "Blok 1", the name, the timer mode and minutes on the right, and `.app-exs` with one `.app-ex` per exercise.
- **Before the start, or when the member has no spot:** read only. Name and description, no checkboxes.
- **From the start, for a member with a spot:** a checkbox (24px in a 44px target) and a row that opens (`<details>`) with Sets, Herhalingen and Notitie. "2 van 4 gelogd" top right counts the ticked exercises.
- **Saving:** a tick saves at once. The fields save with "Opslaan" (`sl-btn-ink`), and saving them also ticks the exercise. If saving fails, keep what was typed and show one line under the button.
- **Closed row:** once logged, the second line shows what was logged ("4 × 5 · 60 kg, ging goed") instead of the description.
- Logging stays open after the lesson, so "Aanvullen" in the logbook leads here.
- **No workout yet:** "De workout staat er nog niet in. Je coach zet hem er voor de les bij."
- Notes are the member's own; coaches can read them. Never orange.

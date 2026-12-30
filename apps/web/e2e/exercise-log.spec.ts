import {
    expect,
    test,
    type APIRequestContext,
    type Page,
} from "@playwright/test";

import { USERS, loginViaApi } from "./fixtures";
import {
    cleanup,
    createEnrollment,
    createLesson,
    memberId,
    openContext,
    type Created,
} from "./lessonHelpers";

const MINUTE = 60;

const fromNow = (seconds: number) => new Date(Date.now() + seconds * 1000);

const WORKOUT_BLOCKS = [
    {
        name: "Warming-up",
        description: "Rustig inwerken",
        duration: 10,
        timerMode: "countdown",
        exercises: [
            { name: "Roeien", description: "5 minuten rustig" },
            { name: "Mobiliteit heupen", description: "2 rondes" },
        ],
    },
    {
        name: "Strength",
        description: "Krachtblok",
        duration: 16,
        timerMode: "emom",
        exercises: [
            { name: "Back squat", description: "5 herhalingen, elke minuut" },
            { name: "Push-up", description: "10 herhalingen" },
        ],
    },
];

type TrackingExerciseDoc = {
    lessonExerciseId: string;
    exerciseName: string;
    exerciseDescription?: string | null;
    sets?: number | null;
    reps?: string | null;
    notes?: string | null;
    completed?: boolean | null;
};

type TrackingBlockDoc = {
    lessonBlockId: string;
    workoutName: string;
    workoutDescription?: string | null;
    duration?: number | null;
    exercises?: TrackingExerciseDoc[];
};

type TrackingDoc = {
    id: number;
    workoutBlocks?: TrackingBlockDoc[] | null;
};

const trackingDocs = async (
    coach: APIRequestContext,
    lessonId: number,
): Promise<TrackingDoc[]> => {
    const res = await coach.get(
        `/api/lesson-exercise-tracking?where[lesson][equals]=${lessonId}&depth=0`,
    );
    expect(res.ok(), "GET lesson-exercise-tracking").toBeTruthy();
    const body = (await res.json()) as { docs: TrackingDoc[] };

    return body.docs;
};

const exercisesOf = (doc: TrackingDoc | undefined): TrackingExerciseDoc[] =>
    (doc?.workoutBlocks ?? []).flatMap((block) => block.exercises ?? []);

const findExercise = (
    doc: TrackingDoc | undefined,
    name: string,
): TrackingExerciseDoc | undefined =>
    exercisesOf(doc).find((exercise) => exercise.exerciseName === name);

const openLesson = async (page: Page, lessonId: number) => {
    await loginViaApi(page.request, USERS.member.email);
    await page.goto(`/dashboard/lessen/${lessonId}`);
    await expect(page.locator("#workout")).toBeVisible();
};

test.describe("Exercise log", () => {
    let coach: APIRequestContext;
    let member: APIRequestContext;
    let userId: number;
    let created: Created;

    test.beforeEach(async ({ playwright, baseURL }) => {
        created = {};
        coach = await openContext(playwright, baseURL);
        member = await openContext(playwright, baseURL);
        await loginViaApi(coach, USERS.coach.email);
        await loginViaApi(member, USERS.member.email);
        userId = await memberId(member);
    });

    test.afterEach(async () => {
        await cleanup(coach, created);
        await coach.dispose();
        await member.dispose();
    });

    const startLesson = async (startDate: Date, enroll = true) => {
        created.lessonId = await createLesson(coach, startDate, {
            workoutBlocks: WORKOUT_BLOCKS,
        });

        if (enroll) {
            created.enrollmentId = await createEnrollment(
                coach,
                userId,
                created.lessonId,
                "assigned",
            );
        }

        return created.lessonId;
    };

    test("is read only before the lesson starts", async ({ page }) => {
        const lessonId = await startLesson(fromNow(60 * MINUTE));

        await openLesson(page, lessonId);

        const workout = page.locator("#workout");
        await expect(
            workout.getByRole("heading", { name: "Workout", exact: true }),
        ).toBeVisible();
        await expect(
            workout.getByRole("heading", { name: "Warming-up" }),
        ).toBeVisible();
        await expect(workout.getByText("Roeien")).toBeVisible();
        await expect(workout.getByText("5 minuten rustig")).toBeVisible();
        await expect(workout.getByText("EMOM · 16 min")).toBeVisible();
        await expect(workout.getByRole("checkbox")).toHaveCount(0);
        await expect(
            workout.getByRole("button", { name: "Opslaan" }),
        ).toHaveCount(0);
    });

    test("ticks an exercise and still shows it after a reload", async ({
        page,
    }) => {
        const lessonId = await startLesson(fromNow(-10 * MINUTE));
        await openLesson(page, lessonId);

        const workout = page.locator("#workout");
        const roeien = workout.getByRole("checkbox", {
            name: "Roeien gedaan",
        });
        await expect(roeien).not.toBeChecked();
        await roeien.click();
        await expect(roeien).toBeChecked();
        await expect(workout.getByRole("status")).toHaveText("1 van 4 gelogd");

        await expect
            .poll(
                async () =>
                    findExercise(
                        (await trackingDocs(coach, lessonId))[0],
                        "Roeien",
                    )?.completed,
            )
            .toBe(true);

        await page.reload();
        await expect(
            page
                .locator("#workout")
                .getByRole("checkbox", { name: "Roeien gedaan" }),
        ).toBeChecked();
        await expect(page.locator("#workout").getByRole("status")).toHaveText(
            "1 van 4 gelogd",
        );
    });

    test("saves the fields, ticks the exercise and shows the summary after a reload", async ({
        page,
    }) => {
        const lessonId = await startLesson(fromNow(-10 * MINUTE));
        await openLesson(page, lessonId);

        const row = page
            .locator("#workout li")
            .filter({ hasText: "Back squat" });
        await row.locator("summary").click();
        await row.getByLabel("Sets").fill("4");
        await row.getByLabel("Herhalingen").fill("5");
        await row.getByLabel("Notitie").fill("60 kg, ging goed");
        await row.getByRole("button", { name: "Opslaan" }).click();

        await expect(
            row.getByRole("checkbox", { name: "Back squat gedaan" }),
        ).toBeChecked();

        await expect
            .poll(async () => {
                const backSquat = findExercise(
                    (await trackingDocs(coach, lessonId))[0],
                    "Back squat",
                );

                return {
                    completed: backSquat?.completed,
                    sets: backSquat?.sets,
                    reps: backSquat?.reps,
                    notes: backSquat?.notes,
                };
            })
            .toEqual({
                completed: true,
                sets: 4,
                reps: "5",
                notes: "60 kg, ging goed",
            });

        await page.reload();
        const reloadedRow = page
            .locator("#workout li")
            .filter({ hasText: "Back squat" });
        await expect(
            reloadedRow.getByRole("checkbox", { name: "Back squat gedaan" }),
        ).toBeChecked();
        await expect(
            reloadedRow.getByText("4 × 5 · 60 kg, ging goed"),
        ).toBeVisible();
        await expect(page.locator("#workout").getByRole("status")).toHaveText(
            "1 van 4 gelogd",
        );
    });

    test("saves several very quick ticks without losing one", async ({
        page,
    }) => {
        const lessonId = await startLesson(fromNow(-10 * MINUTE));
        await openLesson(page, lessonId);

        const workout = page.locator("#workout");
        const roeien = workout.getByRole("checkbox", {
            name: "Roeien gedaan",
        });
        const mobiliteit = workout.getByRole("checkbox", {
            name: "Mobiliteit heupen gedaan",
        });
        const backSquat = workout.getByRole("checkbox", {
            name: "Back squat gedaan",
        });

        await roeien.click();
        await mobiliteit.click();
        await backSquat.click();

        await expect(roeien).toBeChecked();
        await expect(mobiliteit).toBeChecked();
        await expect(backSquat).toBeChecked();
        await expect(workout.getByRole("status")).toHaveText("3 van 4 gelogd");

        await expect
            .poll(async () =>
                exercisesOf((await trackingDocs(coach, lessonId))[0])
                    .filter((exercise) => exercise.completed)
                    .map((exercise) => exercise.exerciseName)
                    .sort(),
            )
            .toEqual(["Back squat", "Mobiliteit heupen", "Roeien"]);
    });

    test("gives someone without a spot no checkboxes", async ({ page }) => {
        const lessonId = await startLesson(fromNow(-10 * MINUTE), false);
        await openLesson(page, lessonId);

        const workout = page.locator("#workout");
        await expect(workout.getByText("Back squat")).toBeVisible();
        await expect(workout.getByText("10 herhalingen")).toBeVisible();
        await expect(workout.getByRole("checkbox")).toHaveCount(0);
        await expect(
            workout.getByRole("button", { name: "Opslaan" }),
        ).toHaveCount(0);
    });

    test("keeps the workout names and the other exercises as they were", async ({
        page,
    }) => {
        const lessonId = await startLesson(fromNow(-10 * MINUTE));
        await openLesson(page, lessonId);

        const row = page.locator("#workout li").filter({ hasText: "Roeien" });
        await row.locator("summary").click();
        await row.getByLabel("Sets").fill("2");
        await row.getByLabel("Herhalingen").fill("10");
        await row.getByLabel("Notitie").fill("Rustig tempo");
        await row.getByRole("button", { name: "Opslaan" }).click();

        await expect
            .poll(
                async () =>
                    findExercise(
                        (await trackingDocs(coach, lessonId))[0],
                        "Roeien",
                    )?.completed,
            )
            .toBe(true);

        const docs = await trackingDocs(coach, lessonId);
        expect(docs).toHaveLength(1);
        const blocks = docs[0].workoutBlocks ?? [];

        expect(blocks.map((block) => block.workoutName)).toEqual([
            "Warming-up",
            "Strength",
        ]);
        expect(blocks.map((block) => block.workoutDescription)).toEqual([
            "Rustig inwerken",
            "Krachtblok",
        ]);
        expect(blocks.map((block) => block.duration)).toEqual([10, 16]);
        expect(
            blocks.map((block) =>
                (block.exercises ?? []).map(
                    (exercise) => exercise.exerciseName,
                ),
            ),
        ).toEqual([
            ["Roeien", "Mobiliteit heupen"],
            ["Back squat", "Push-up"],
        ]);

        const roeien = findExercise(docs[0], "Roeien");
        expect(roeien).toMatchObject({
            exerciseDescription: "5 minuten rustig",
            completed: true,
            sets: 2,
            reps: "10",
            notes: "Rustig tempo",
        });

        for (const other of ["Mobiliteit heupen", "Back squat", "Push-up"]) {
            const exercise = findExercise(docs[0], other);
            expect(exercise?.exerciseName).toBe(other);
            expect(exercise?.completed ?? false).toBe(false);
            expect(exercise?.sets ?? null).toBeNull();
            expect(exercise?.reps ?? null).toBeNull();
            expect(exercise?.notes ?? null).toBeNull();
        }
    });
});

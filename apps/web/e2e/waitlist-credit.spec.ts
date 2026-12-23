import {
    expect,
    test,
    type APIRequestContext,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { DAY, HOUR, USERS, loginViaApi } from "./fixtures";

/** Payload only reads the auth cookie when the request carries an allowed Origin (csrf). */
const openContext = (
    playwright: PlaywrightWorkerArgs["playwright"],
    baseURL: string | undefined,
) =>
    playwright.request.newContext({
        baseURL,
        extraHTTPHeaders: { origin: baseURL! },
    });

const memberId = async (member: APIRequestContext) => {
    const res = await member.get("/api/users/me");
    expect(res.ok(), "GET /api/users/me").toBeTruthy();
    const body = (await res.json()) as { user: { id: number } };

    return body.user.id;
};

const createLesson = async (coach: APIRequestContext, startDate: Date) => {
    const res = await coach.post("/api/lessons", {
        data: {
            title: "E2E wachtlijst-creditles",
            type: "group",
            startDate: startDate.toISOString(),
            endDate: new Date(startDate.getTime() + HOUR * 1000).toISOString(),
        },
    });
    expect(res.status(), "POST /api/lessons").toBe(201);
    const body = (await res.json()) as { doc: { id: number } };

    return body.doc.id;
};

const createEnrollment = async (
    coach: APIRequestContext,
    userId: number,
    lessonId: number,
    status: string,
) => {
    const res = await coach.post("/api/lesson-enrollments", {
        data: { user: userId, lesson: lessonId, status },
    });
    expect(res.status(), "POST /api/lesson-enrollments").toBe(201);
    const body = (await res.json()) as { doc: { id: number } };

    return body.doc.id;
};

const enrollmentStatus = async (
    coach: APIRequestContext,
    enrollmentId: number,
) => {
    const res = await coach.get(`/api/lesson-enrollments/${enrollmentId}`);
    expect(res.ok(), `GET enrollment ${enrollmentId}`).toBeTruthy();
    const body = (await res.json()) as { status: string };

    return body.status;
};

type Created = {
    lessonId?: number;
    enrollmentId?: number;
};

const cleanup = async (coach: APIRequestContext, created: Created) => {
    if (created.enrollmentId !== undefined) {
        const res = await coach.delete(
            `/api/lesson-enrollments/${created.enrollmentId}`,
        );
        expect(
            res.ok(),
            `DELETE enrollment ${created.enrollmentId}`,
        ).toBeTruthy();
    }

    if (created.lessonId !== undefined) {
        // Enrolling also creates an exercise log, which keeps the lesson from being deleted.
        await coach.delete(
            `/api/lesson-exercise-tracking?where[lesson][equals]=${created.lessonId}`,
        );
        const res = await coach.delete(`/api/lessons/${created.lessonId}`);
        expect(res.ok(), `DELETE lesson ${created.lessonId}`).toBeTruthy();
    }
};

test.describe("Waitlist credit", () => {
    test("a member cannot put a completed enrollment on the waitlist", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const created: Created = {};

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            const userId = await memberId(member);
            created.lessonId = await createLesson(
                coach,
                new Date(Date.now() - HOUR * 1000),
            );
            created.enrollmentId = await createEnrollment(
                coach,
                userId,
                created.lessonId,
                "completed",
            );

            const res = await member.patch(
                `/api/lesson-enrollments/${created.enrollmentId}`,
                { data: { status: "waitlisted" } },
            );
            expect(res.status()).toBe(400);

            expect(await enrollmentStatus(coach, created.enrollmentId)).toBe(
                "completed",
            );
        } finally {
            await cleanup(coach, created);
            await coach.dispose();
            await member.dispose();
        }
    });

    test("a member cannot put a late-cancelled enrollment on the waitlist", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const created: Created = {};

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            const userId = await memberId(member);
            created.lessonId = await createLesson(
                coach,
                new Date(Date.now() - HOUR * 1000),
            );
            created.enrollmentId = await createEnrollment(
                coach,
                userId,
                created.lessonId,
                "assigned",
            );

            const cancel = await member.patch(
                `/api/lesson-enrollments/${created.enrollmentId}`,
                { data: { status: "cancelled" } },
            );
            expect(cancel.status()).toBe(200);

            const res = await member.patch(
                `/api/lesson-enrollments/${created.enrollmentId}`,
                { data: { status: "waitlisted" } },
            );
            expect(res.status()).toBe(400);

            expect(await enrollmentStatus(coach, created.enrollmentId)).toBe(
                "cancelled",
            );
        } finally {
            await cleanup(coach, created);
            await coach.dispose();
            await member.dispose();
        }
    });

    test("a member may put a freely cancelled enrollment on the waitlist", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const created: Created = {};

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            const userId = await memberId(member);
            created.lessonId = await createLesson(
                coach,
                new Date(Date.now() + 7 * DAY * 1000),
            );
            created.enrollmentId = await createEnrollment(
                coach,
                userId,
                created.lessonId,
                "assigned",
            );

            const cancel = await member.patch(
                `/api/lesson-enrollments/${created.enrollmentId}`,
                { data: { status: "cancelled" } },
            );
            expect(cancel.status()).toBe(200);

            const res = await member.patch(
                `/api/lesson-enrollments/${created.enrollmentId}`,
                { data: { status: "waitlisted" } },
            );
            expect(res.status()).toBe(200);

            expect(await enrollmentStatus(coach, created.enrollmentId)).toBe(
                "waitlisted",
            );
        } finally {
            await cleanup(coach, created);
            await coach.dispose();
            await member.dispose();
        }
    });
});

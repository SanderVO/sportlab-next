import { expect, test } from "@playwright/test";

import { DAY, HOUR, USERS, loginViaApi } from "./fixtures";
import {
    cleanup,
    createEnrollment,
    createLesson,
    enrollmentStatus,
    memberId,
    openContext,
    type Created,
} from "./lessonHelpers";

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
                new Date(Date.now() + 3 * 60 * 1000),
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

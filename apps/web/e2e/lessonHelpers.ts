import {
    expect,
    type APIRequestContext,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { HOUR } from "./fixtures";

/** Payload only reads the auth cookie when the request carries an allowed Origin (csrf). */
export const openContext = (
    playwright: PlaywrightWorkerArgs["playwright"],
    baseURL: string | undefined,
) =>
    playwright.request.newContext({
        baseURL,
        extraHTTPHeaders: { origin: baseURL! },
    });

export const memberId = async (member: APIRequestContext) => {
    const res = await member.get("/api/users/me");
    expect(res.ok(), "GET /api/users/me").toBeTruthy();
    const body = (await res.json()) as { user: { id: number } };

    return body.user.id;
};

/** An open group lesson of an hour, unless `data` says otherwise. */
export const createLesson = async (
    coach: APIRequestContext,
    startDate: Date,
    data: Record<string, unknown> = {},
) => {
    const res = await coach.post("/api/lessons", {
        data: {
            title: "E2E wachtlijst-creditles",
            type: "group",
            status: "open",
            startDate: startDate.toISOString(),
            endDate: new Date(startDate.getTime() + HOUR * 1000).toISOString(),
            ...data,
        },
    });
    expect(res.status(), "POST /api/lessons").toBe(201);
    const body = (await res.json()) as { doc: { id: number } };

    return body.doc.id;
};

export const createEnrollment = async (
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

export const enrollmentStatus = async (
    coach: APIRequestContext,
    enrollmentId: number,
) => {
    const res = await coach.get(`/api/lesson-enrollments/${enrollmentId}`);
    expect(res.ok(), `GET enrollment ${enrollmentId}`).toBeTruthy();
    const body = (await res.json()) as { status: string };

    return body.status;
};

export type Created = {
    lessonId?: number;
    enrollmentId?: number;
};

export const cleanup = async (coach: APIRequestContext, created: Created) => {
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

import { expect, test, type APIRequestContext } from "@playwright/test";

import {
    getBookingState,
    isFollowed,
    lessonRefusal,
} from "../src/utilities/bookingRules";
import type { CreditBalance } from "../src/utilities/credits";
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

const MINUTE = 60;

const fromNow = (seconds: number) => new Date(Date.now() + seconds * 1000);

test.describe("What a member may do with their own enrollment", () => {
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

    const enroll = async (
        startDate: Date,
        status: string,
        lesson: Record<string, unknown> = {},
    ) => {
        created.lessonId = await createLesson(coach, startDate, lesson);
        created.enrollmentId = await createEnrollment(
            coach,
            userId,
            created.lessonId,
            status,
        );
    };

    const change = async (status: string) => {
        const res = await member.patch(
            `/api/lesson-enrollments/${created.enrollmentId}`,
            { data: { status } },
        );
        const body = (await res.json()) as {
            errors?: Array<{ message: string }>;
        };

        return { status: res.status(), error: body.errors?.[0]?.message };
    };

    test("cancels before the start", async () => {
        await enroll(fromNow(DAY), "assigned");

        expect((await change("cancelled")).status).toBe(200);
    });

    test("cannot cancel once the lesson has started", async () => {
        await enroll(fromNow(-10 * MINUTE), "assigned");

        expect(await change("cancelled")).toEqual({
            status: 400,
            error: "Deze les is al begonnen.",
        });
        expect(await enrollmentStatus(coach, created.enrollmentId!)).toBe(
            "assigned",
        );
    });

    for (const [status, error] of [
        ["closed", "Je kunt deze les niet zelf boeken. Vraag het je coach."],
        ["cancelled", "Deze les gaat niet door."],
    ] as const) {
        test(`cannot book or wait for a ${status} lesson`, async () => {
            await enroll(fromNow(DAY), "cancelled", { status });

            expect(await change("assigned")).toEqual({ status: 400, error });
            expect(await change("waitlisted")).toEqual({ status: 400, error });
        });
    }

    test("cannot book a lesson that has started", async () => {
        await enroll(fromNow(-10 * MINUTE), "cancelled");

        expect(await change("assigned")).toEqual({
            status: 400,
            error: "Deze les is al begonnen.",
        });
    });

    test("cannot mark an enrollment as completed", async () => {
        await enroll(fromNow(DAY), "assigned");

        expect((await change("completed")).status).toBe(400);
    });

    test("books an open semi-PT lesson only with a PT credit", async () => {
        await enroll(fromNow(DAY), "cancelled", { type: "semi_pt" });

        // The lesson is bookable; the e2e member has no subscription.
        expect(await change("assigned")).toEqual({
            status: 400,
            error: "Dit zit niet in je abonnement.",
        });

        const credit = await coach.post("/api/credit-adjustments", {
            data: {
                user: userId,
                creditType: "pt",
                amount: 1,
                date: fromNow(DAY).toISOString(),
            },
        });
        expect(credit.status()).toBe(201);
        const { doc } = (await credit.json()) as { doc: { id: number } };

        try {
            expect((await change("assigned")).status).toBe(200);
        } finally {
            await coach.delete(`/api/credit-adjustments/${doc.id}`);
        }
    });

    test("a coach plans a PT lesson with a member, who can cancel but not rebook it", async () => {
        // PT stays closed, even when someone tries to open it.
        await enroll(fromNow(DAY), "assigned", { type: "pt", status: "open" });

        const lesson = await coach.get(`/api/lessons/${created.lessonId}`);
        expect(((await lesson.json()) as { status: string }).status).toBe(
            "closed",
        );

        expect((await change("cancelled")).status).toBe(200);
        expect((await change("assigned")).status).toBe(400);
    });

    test("a coach cannot take part in their own lesson", async () => {
        const coachId = await memberId(coach);

        created.lessonId = await createLesson(coach, fromNow(2 * DAY), {
            coaches: [coachId],
        });

        for (const status of ["assigned", "waitlisted"]) {
            const res = await coach.post("/api/lesson-enrollments", {
                data: { user: coachId, lesson: created.lessonId, status },
                headers: { "accept-language": "nl" },
            });

            expect(res.status(), status).toBe(400);
            expect(await res.text()).toContain(
                "Een coach kan niet meedoen aan de eigen les.",
            );
        }

        // Members still can.
        created.enrollmentId = await createEnrollment(
            coach,
            userId,
            created.lessonId,
            "assigned",
        );
    });

    test("someone who becomes the coach can cancel their booking but not book again", async () => {
        const coachId = await memberId(coach);

        created.lessonId = await createLesson(coach, fromNow(2 * DAY));
        created.enrollmentId = await createEnrollment(
            coach,
            coachId,
            created.lessonId,
            "assigned",
        );

        const assigned = await coach.patch(`/api/lessons/${created.lessonId}`, {
            data: { coaches: [coachId] },
        });
        expect(assigned.ok()).toBeTruthy();

        const setStatus = async (status: string) =>
            (
                await coach.patch(
                    `/api/lesson-enrollments/${created.enrollmentId}`,
                    { data: { status } },
                )
            ).status();

        expect(await setStatus("cancelled")).toBe(200);
        expect(await setStatus("assigned")).toBe(400);
        expect(await enrollmentStatus(coach, created.enrollmentId)).toBe(
            "cancelled",
        );
    });

    test("a spot is offered when a closed lesson opens, not before", async () => {
        await enroll(fromNow(DAY), "waitlisted", {
            type: "open_gym",
            status: "closed",
            spots: 1,
        });

        const offeredAt = async () => {
            const res = await coach.get(
                `/api/lesson-enrollments/${created.enrollmentId}`,
            );

            return ((await res.json()) as { waitlistNotifiedAt?: string })
                .waitlistNotifiedAt;
        };
        const update = (data: Record<string, unknown>) =>
            coach.patch(`/api/lessons/${created.lessonId}`, { data });

        await update({ spots: 2 });
        expect(await offeredAt()).toBeFalsy();

        await update({ status: "open" });
        expect(await offeredAt()).toBeTruthy();
    });
});

test.describe("Booking state", () => {
    const now = new Date("2026-11-03T12:00:00Z");
    const at = (hours: number) =>
        new Date(now.getTime() + hours * HOUR * 1000).toISOString();
    const lesson = {
        type: "group",
        status: "open",
        startDate: at(24),
        endDate: at(25),
    } as const;
    const pastLesson = { ...lesson, startDate: at(-2), endDate: at(-1) };
    const credit = {
        access: "active",
        planCredits: 8,
        adjustments: 0,
        left: 3,
    } as CreditBalance;
    const state = (
        overrides: Partial<Parameters<typeof getBookingState>[0]> = {},
    ) => getBookingState({ lesson, freeSpots: 4, credit, now, ...overrides });

    test("follows the credits and the free spots", () => {
        expect(state()).toEqual({ kind: "open" });
        expect(state({ freeSpots: null })).toEqual({ kind: "open" });
        expect(state({ freeSpots: 0 })).toEqual({ kind: "full" });
        expect(state({ credit: null })).toEqual({ kind: "open" });

        for (const [balance, refusal] of [
            [{ left: 0 }, "noCredits"],
            [{ left: 0, planCredits: 0 }, "notInSubscription"],
            [{ left: 0, access: "none" }, "notInSubscription"],
            [{ left: 0, access: "inactive" }, "subscriptionInactive"],
        ] as const) {
            const broke = { ...credit, ...balance } as CreditBalance;

            expect(state({ credit: broke })).toEqual({
                kind: "refused",
                refusal,
            });
            // The waitlist costs nothing.
            expect(state({ credit: broke, freeSpots: 0 }).kind).toBe("full");
        }
    });

    test("follows the enrollment", () => {
        expect(state({ enrollment: { status: "assigned" } })).toEqual({
            kind: "enrolled",
            canCancel: true,
        });
        expect(state({ enrollment: { status: "waitlisted" } }).kind).toBe(
            "waitlisted",
        );
        expect(
            state({
                enrollment: { status: "waitlisted", waitlistNotifiedAt: at(0) },
            }),
        ).toEqual({ kind: "spotOffered", refusal: null });
        expect(state({ enrollment: { status: "cancelled" } }).kind).toBe(
            "open",
        );
        // During the lesson.
        expect(
            state({
                lesson: { ...lesson, startDate: at(-0.5), endDate: at(0.5) },
                enrollment: { status: "assigned" },
            }),
        ).toEqual({ kind: "enrolled", canCancel: false });
    });

    test("keeps a coach out of their own lesson", () => {
        const own = { isOwnLesson: true, credit: null };

        expect(state(own).kind).toBe("ownLesson");
        expect(state({ ...own, freeSpots: 0 }).kind).toBe("ownLesson");
        expect(state({ ...own, lesson: pastLesson }).kind).toBe("past");
        // Booked or waiting from before they became the coach: they can still get out.
        expect(state({ ...own, enrollment: { status: "assigned" } })).toEqual({
            kind: "enrolled",
            canCancel: true,
        });
        expect(
            state({ ...own, enrollment: { status: "waitlisted" } }).kind,
        ).toBe("waitlisted");
    });

    test("follows the lesson", () => {
        expect(lessonRefusal({ ...lesson, type: "pt" }, now)).toBe(
            "lessonClosed",
        );
        expect(lessonRefusal({ ...lesson, type: "semi_pt" }, now)).toBeNull();
        expect(state({ lesson: { ...lesson, status: "closed" } }).kind).toBe(
            "closed",
        );
        expect(state({ lesson: { ...lesson, status: "cancelled" } }).kind).toBe(
            "cancelled",
        );
        expect(state({ lesson: pastLesson }).kind).toBe("past");
    });

    test("a lesson counts as followed once it is over, except for a no-show", () => {
        const assigned = { status: "assigned" } as const;

        expect(isFollowed(assigned, pastLesson, now)).toBe(true);
        expect(isFollowed(assigned, lesson, now)).toBe(false);
        expect(isFollowed({ status: "cancelled" }, pastLesson, now)).toBe(
            false,
        );
        expect(
            isFollowed(assigned, { ...pastLesson, status: "cancelled" }, now),
        ).toBe(false);
        expect(
            state({
                lesson: pastLesson,
                enrollment: { ...assigned, attendance: "absent" },
            }).kind,
        ).toBe("missed");
    });
});

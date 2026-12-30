import { randomInt } from "node:crypto";
import {
    expect,
    test,
    type APIRequestContext,
    type Locator,
    type Page,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { E2E_PASSWORD, HOUR, USERS, loginViaApi } from "./fixtures";
import { createLesson, openContext } from "./lessonHelpers";
import { dayKey, getWeek } from "../src/memberZone/calendar";
import { partsInTimeZone, zonedMidnight } from "../src/utilities/creditPeriod";

type IdDoc = { id: number };
type Resources = {
    lessonIds: number[];
    enrollmentIds: number[];
    adjustmentIds: number[];
    subscriptionIds: number[];
    priceIds: number[];
    planIds: number[];
    userIds: number[];
};

type Playwright = PlaywrightWorkerArgs["playwright"];

const MS_PER_HOUR = HOUR * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const MS_PER_MINUTE = 60 * 1000;

const uniqueToken = () =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const randomIp = () =>
    `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

const amsterdamTime = (
    year: number,
    month: number,
    day: number,
    hour: number,
    minute = 0,
): Date => {
    const desired = Date.UTC(year, month - 1, day, hour, minute);
    let guess = new Date(desired);

    for (let pass = 0; pass < 2; pass++) {
        const parts = partsInTimeZone(guess);
        const represented = Date.UTC(
            parts.year,
            parts.month - 1,
            parts.day,
            parts.hour,
            parts.minute,
        );

        guess = new Date(guess.getTime() + desired - represented);
    }

    return guess;
};

const dayMonthLong = new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
});
const monthLong = new Intl.DateTimeFormat("nl-NL", {
    month: "long",
    timeZone: "Europe/Amsterdam",
});
const weekdayShort = new Intl.DateTimeFormat("nl-NL", {
    weekday: "short",
    timeZone: "Europe/Amsterdam",
});

const withYear = (text: string, date: Date, now: Date): string => {
    const year = partsInTimeZone(date).year;

    return year === partsInTimeZone(now).year ? text : `${text} ${year}`;
};

const formatLongDate = (date: Date, now = new Date()): string =>
    withYear(dayMonthLong.format(date), date, now);

const formatMonthYear = (date: Date): string =>
    `${monthLong.format(date)} ${partsInTimeZone(date).year}`;

const formatMonthPeriod = (date: Date, now = new Date()): string => {
    const month = monthLong.format(date);
    const year = partsInTimeZone(date).year;

    return year === partsInTimeZone(now).year ? month : `${month} ${year}`;
};

const formatCreditDate = (date: Date, now = new Date()): string =>
    `${weekdayShort.format(date)} ${formatLongDate(date, now)}`;

const escapeRegExp = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const creditRow = (
    scope: Locator,
    date: Date,
    outcome: string,
    now = new Date(),
) => {
    const text = `${formatCreditDate(date, now)} · ${outcome}`;

    return scope.getByText(new RegExp(`^${escapeRegExp(text)}$`, "i"));
};

const region = (page: Page, name: string) =>
    page.locator("main").getByRole("region", { name, exact: true });

const inBatches = async <T>(
    items: readonly T[],
    size: number,
    run: (item: T) => Promise<void>,
) => {
    for (let index = 0; index < items.length; index += size) {
        await Promise.all(items.slice(index, index + size).map(run));
    }
};

const postId = async (
    context: APIRequestContext,
    path: string,
    data: Record<string, unknown>,
): Promise<number> => {
    const res = await context.post(path, { data });

    expect(res.status(), `POST ${path}`).toBe(201);

    return ((await res.json()) as { doc: IdDoc }).doc.id;
};

const remove = async (context: APIRequestContext, path: string) => {
    const res = await context.delete(path);

    if (res.status() === 404) return;

    expect(res.ok(), `DELETE ${path} -> ${res.status()}`).toBeTruthy();
};

const newRequest = (
    playwright: Playwright,
    baseURL: string | undefined,
    ip = randomIp(),
) =>
    playwright.request.newContext({
        baseURL,
        extraHTTPHeaders: { origin: baseURL ?? "", "cf-connecting-ip": ip },
    });

const loginWithPassword = (
    request: APIRequestContext,
    email: string,
    password: string,
) => request.post("/api/users/login", { data: { email, password } });

test.describe("Ik page", () => {
    let admin: APIRequestContext;
    let coach: APIRequestContext;
    let extraContexts: APIRequestContext[];
    let resources: Resources;

    test.beforeEach(async ({ playwright, baseURL }) => {
        resources = {
            lessonIds: [],
            enrollmentIds: [],
            adjustmentIds: [],
            subscriptionIds: [],
            priceIds: [],
            planIds: [],
            userIds: [],
        };
        extraContexts = [];
        admin = await openContext(playwright, baseURL);
        coach = await openContext(playwright, baseURL);
        await loginViaApi(admin, USERS.admin.email);
        await loginViaApi(coach, USERS.coach.email);
    });

    test.afterEach(async () => {
        try {
            await inBatches(resources.enrollmentIds, 5, (enrollmentId) =>
                remove(coach, `/api/lesson-enrollments/${enrollmentId}`),
            );
            await inBatches(resources.lessonIds, 5, async (lessonId) => {
                await remove(
                    coach,
                    `/api/lesson-exercise-tracking?where[lesson][equals]=${lessonId}&limit=200`,
                );
                await remove(coach, `/api/lessons/${lessonId}`);
            });
            await inBatches(resources.adjustmentIds, 5, (adjustmentId) =>
                remove(admin, `/api/credit-adjustments/${adjustmentId}`),
            );
            await inBatches(resources.subscriptionIds, 5, (subscriptionId) =>
                remove(admin, `/api/subscriptions/${subscriptionId}`),
            );
            for (const planId of resources.planIds) {
                const res = await admin.patch(
                    `/api/subscription-plans/${planId}`,
                    { data: { currentPrice: null } },
                );

                if (res.status() !== 404) {
                    expect(
                        res.ok(),
                        `PATCH plan ${planId} currentPrice -> ${res.status()}`,
                    ).toBeTruthy();
                }
            }
            await inBatches(resources.priceIds, 5, (priceId) =>
                remove(admin, `/api/subscription-plan-prices/${priceId}`),
            );
            await inBatches(resources.planIds, 5, (planId) =>
                remove(admin, `/api/subscription-plans/${planId}`),
            );
            await inBatches(resources.userIds, 5, (userId) =>
                remove(admin, `/api/users/${userId}?overrideLock=true`),
            );
        } finally {
            await admin.dispose();
            await coach.dispose();
            for (const context of extraContexts) {
                await context.dispose();
            }
        }
    });

    const createUser = async (
        roles: string[] = ["user"],
        firstName = "Lid",
    ) => {
        const token = uniqueToken();
        const email = `ik-${token}@example.test`;
        // Unique: the name becomes the slug, which must be unique too.
        const lastName = `Test ${token}`;
        const id = await postId(admin, "/api/users", {
            email,
            password: E2E_PASSWORD,
            firstName,
            lastName,
            roles,
            status: "active",
            language: "nl",
        });

        resources.userIds.push(id);

        return {
            id,
            email,
            firstName,
            lastName,
            name: `${firstName} ${lastName}`,
        };
    };

    const openApi = async (
        playwright: Playwright,
        baseURL: string | undefined,
        email: string,
    ) => {
        const api = await openContext(playwright, baseURL);

        extraContexts.push(api);
        await loginViaApi(api, email);

        return api;
    };

    const createPlan = async ({
        name,
        groupCreditsPerMonth,
        ptCreditsPerWeek,
    }: {
        name: string;
        groupCreditsPerMonth: number;
        ptCreditsPerWeek: number;
    }): Promise<number> => {
        const id = await postId(admin, "/api/subscription-plans", {
            name,
            groupCreditsPerMonth,
            ptCreditsPerWeek,
            active: true,
        });

        resources.planIds.push(id);

        return id;
    };

    const createPrice = async (
        planId: number,
        amountCents: number,
        interval: "month" | "year",
    ): Promise<number> => {
        const id = await postId(admin, "/api/subscription-plan-prices", {
            plan: planId,
            amountCents,
            currency: "eur",
            interval,
            active: true,
        });

        resources.priceIds.push(id);

        return id;
    };

    const createSubscription = async (
        userId: number,
        planId: number,
        data: Record<string, unknown> = {},
    ): Promise<number> => {
        const id = await postId(admin, "/api/subscriptions", {
            user: userId,
            plan: planId,
            status: "active",
            ...data,
        });

        resources.subscriptionIds.push(id);

        return id;
    };

    const createAdjustment = async (
        api: APIRequestContext,
        userId: number,
        data: Record<string, unknown>,
    ): Promise<number> => {
        const id = await postId(api, "/api/credit-adjustments", {
            user: userId,
            creditType: "group",
            date: new Date().toISOString(),
            ...data,
        });

        resources.adjustmentIds.push(id);

        return id;
    };

    const makeLesson = async (
        startDate: Date,
        data: Record<string, unknown>,
    ): Promise<number> => {
        const id = await createLesson(coach, startDate, data);

        resources.lessonIds.push(id);

        return id;
    };

    const enroll = async (
        userId: number,
        lessonId: number,
        status: string,
        extra: Record<string, unknown> = {},
    ): Promise<number> => {
        const res = await coach.post("/api/lesson-enrollments", {
            data: { user: userId, lesson: lessonId, status, ...extra },
        });

        expect(res.status(), "POST /api/lesson-enrollments").toBe(201);
        const id = ((await res.json()) as { doc: IdDoc }).doc.id;

        resources.enrollmentIds.push(id);

        return id;
    };

    const openIk = async (page: Page, email: string) => {
        await loginViaApi(page.request, email);
        await page.goto("/dashboard/ik");
        await expect(
            page
                .locator("main")
                .getByRole("heading", { level: 1, name: "Ik", exact: true }),
        ).toBeVisible();
    };

    const planCard = (page: Page, name: string) =>
        page.locator("main").getByRole("region", { name, exact: true });

    const creditOverview = (page: Page) => region(page, "Creditoverzicht");

    const expectNoHorizontalOverflow = async (page: Page) => {
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        document.documentElement.scrollWidth <=
                        window.innerWidth,
                ),
            )
            .toBe(true);
    };

    test("an active subscription shows its plan name, facts, price and tag", async ({
        page,
    }) => {
        const member = await createUser();
        const now = new Date();
        const today = partsInTimeZone(now);
        const periodEnd = amsterdamTime(
            today.year,
            today.month,
            today.day + 10,
            12,
            0,
        );
        const startedAt = amsterdamTime(today.year - 1, 3, 15, 12, 0);
        const planName = `E2E abonnement ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 9,
            ptCreditsPerWeek: 2,
        });
        const priceId = await createPrice(planId, 8900, "month");

        await createSubscription(member.id, planId, {
            price: priceId,
            status: "active",
            currentPeriodEnd: periodEnd.toISOString(),
            startedAt: startedAt.toISOString(),
        });
        await openIk(page, member.email);

        const card = planCard(page, planName);

        await expect(
            card.getByRole("heading", {
                level: 2,
                name: planName,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            card.getByText("Je abonnement", { exact: true }),
        ).toBeVisible();
        await expect(card.getByText("Actief", { exact: true })).toBeVisible();
        await expect(card).toContainText(/€\s89(?![\d,])/);
        await expect(card).not.toContainText("€ 89,00");
        await expect(
            card.getByText("per maand", { exact: true }),
        ).toBeVisible();

        const facts = card.locator("dl");

        await expect(
            facts.getByText("Groepslessen", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText("9 per maand", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText("Personal training", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText("2 per week", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText("Volgende betaling", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText(formatLongDate(periodEnd, now), { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText("Lid sinds", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText(formatMonthYear(startedAt), { exact: true }),
        ).toBeVisible();
        await expect(card.getByText("Stopt op", { exact: true })).toHaveCount(
            0,
        );
        await expect(card.getByText("Loopt tot", { exact: true })).toHaveCount(
            0,
        );
    });

    test("a price with cents and per year, and personal training left out when it gives none", async ({
        page,
    }) => {
        const member = await createUser();
        const now = new Date();
        const today = partsInTimeZone(now);
        const planName = `E2E jaarplan ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 5,
            ptCreditsPerWeek: 0,
        });
        const priceId = await createPrice(planId, 8950, "year");

        await createSubscription(member.id, planId, {
            price: priceId,
            status: "active",
            currentPeriodEnd: amsterdamTime(
                today.year,
                today.month,
                today.day + 10,
                12,
                0,
            ).toISOString(),
        });
        await openIk(page, member.email);

        const card = planCard(page, planName);

        await expect(card).toContainText(/€\s89,50(?!\d)/);
        await expect(card.getByText("per jaar", { exact: true })).toBeVisible();
        await expect(card.getByText("per maand", { exact: true })).toHaveCount(
            0,
        );

        const facts = card.locator("dl");

        await expect(
            facts.getByText("Groepslessen", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText("5 per maand", { exact: true }),
        ).toBeVisible();
        await expect(
            facts.getByText("Personal training", { exact: true }),
        ).toHaveCount(0);
    });

    test("a trialing subscription shows the trial end, falls back to period end, and has no next payment", async ({
        page,
    }) => {
        const member = await createUser();
        const now = new Date();
        const today = partsInTimeZone(now);
        const trialEnd = amsterdamTime(
            today.year,
            today.month,
            today.day + 5,
            12,
            0,
        );
        const periodEnd = amsterdamTime(
            today.year,
            today.month,
            today.day + 10,
            12,
            0,
        );
        const planName = `E2E proef ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 9,
            ptCreditsPerWeek: 0,
        });
        const priceId = await createPrice(planId, 8900, "month");
        const subscriptionId = await createSubscription(member.id, planId, {
            price: priceId,
            status: "trialing",
            trialEndsAt: trialEnd.toISOString(),
            currentPeriodEnd: periodEnd.toISOString(),
        });

        await openIk(page, member.email);

        const card = planCard(page, planName);

        await expect(
            card.getByText("Proefperiode", { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByText("Loopt tot", { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByText(formatLongDate(trialEnd, now), { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByText("Volgende betaling", { exact: true }),
        ).toHaveCount(0);
        await expect(card.getByText("Stopt op", { exact: true })).toHaveCount(
            0,
        );

        const patch = await admin.patch(
            `/api/subscriptions/${subscriptionId}`,
            { data: { trialEndsAt: null } },
        );

        expect(patch.ok(), "PATCH trial subscription").toBeTruthy();
        await page.reload();

        const reloaded = planCard(page, planName);

        await expect(
            reloaded.getByText("Loopt tot", { exact: true }),
        ).toBeVisible();
        await expect(
            reloaded.getByText(formatLongDate(periodEnd, now), {
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            reloaded.getByText("Volgende betaling", { exact: true }),
        ).toHaveCount(0);
    });

    test("a subscription cancelled at period end stays active and says when it stops", async ({
        page,
    }) => {
        const member = await createUser();
        const now = new Date();
        const today = partsInTimeZone(now);
        const periodEnd = amsterdamTime(
            today.year,
            today.month,
            today.day + 10,
            12,
            0,
        );
        const planName = `E2E opgezegd ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 9,
            ptCreditsPerWeek: 0,
        });
        const priceId = await createPrice(planId, 8900, "month");

        await createSubscription(member.id, planId, {
            price: priceId,
            status: "active",
            cancelAtPeriodEnd: true,
            currentPeriodEnd: periodEnd.toISOString(),
        });
        await openIk(page, member.email);

        const card = planCard(page, planName);

        await expect(card.getByText("Actief", { exact: true })).toBeVisible();
        await expect(card.getByText("Stopt op", { exact: true })).toBeVisible();
        await expect(
            card.getByText(formatLongDate(periodEnd, now), { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByText("Volgende betaling", { exact: true }),
        ).toHaveCount(0);
    });

    test("a past due subscription is not active and explains the failed payment", async ({
        page,
    }) => {
        const member = await createUser();
        const now = new Date();
        const today = partsInTimeZone(now);
        const planName = `E2E achterstallig ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 9,
            ptCreditsPerWeek: 0,
        });
        const priceId = await createPrice(planId, 8900, "month");

        await createSubscription(member.id, planId, {
            price: priceId,
            status: "past_due",
            currentPeriodEnd: amsterdamTime(
                today.year,
                today.month,
                today.day + 10,
                12,
                0,
            ).toISOString(),
            startedAt: amsterdamTime(
                today.year - 1,
                3,
                15,
                12,
                0,
            ).toISOString(),
        });
        await openIk(page, member.email);

        const card = planCard(page, planName);

        await expect(
            card.getByText("Niet actief", { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByText("Je abonnement is niet actief.", { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByText(
                "Je laatste betaling is niet gelukt. Zodra die klopt, staan je credits weer klaar.",
                { exact: true },
            ),
        ).toBeVisible();
        await expect(
            card.getByText("Volgende betaling", { exact: true }),
        ).toHaveCount(0);
        await expect(card.getByText("Lid sinds", { exact: true })).toHaveCount(
            0,
        );
    });

    test("a member without a subscription sees none, and staff without one see neither the card nor credits", async ({
        page,
    }) => {
        const member = await createUser();

        await openIk(page, member.email);

        const none = region(page, "Nog geen abonnement.");

        await expect(none).toBeVisible();
        await expect(
            none.getByText(
                "Vraag je coach wat bij je past. Open gym kun je wel al boeken.",
                { exact: true },
            ),
        ).toBeVisible();
        const credits = creditOverview(page);

        await expect(credits).toBeVisible();
        await expect(
            credits.getByText("Nog geen credits.", { exact: true }),
        ).toBeVisible();

        for (const role of ["coach", "admin"] as const) {
            const staff = await createUser(
                [role],
                role === "coach" ? "Coach" : "Beheer",
            );

            await page.context().clearCookies();
            await loginViaApi(page.request, staff.email);
            await page.goto("/dashboard/ik");
            await expect(
                page.locator("main").getByRole("heading", {
                    level: 1,
                    name: "Ik",
                    exact: true,
                }),
            ).toBeVisible();

            const staffMain = page.locator("main");

            await expect(
                staffMain.getByRole("region", {
                    name: "Nog geen abonnement.",
                    exact: true,
                }),
            ).toHaveCount(0);
            await expect(
                staffMain.getByText("Je abonnement", { exact: true }),
            ).toHaveCount(0);
            await expect(
                staffMain.getByRole("region", {
                    name: "Creditoverzicht",
                    exact: true,
                }),
            ).toHaveCount(0);
            await expect(
                staffMain.getByText("Nog geen credits.", { exact: true }),
            ).toHaveCount(0);
        }
    });

    test("credit history of this month lists upcoming, followed, absent and late-cancelled lessons, adjustments and the plan row, and the amounts sum to what is left", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const now = new Date();
        const upcomingStart = new Date(now.getTime() + MS_PER_HOUR);
        const local = partsInTimeZone(now);
        const midnight = zonedMidnight(local.year, local.month, local.day);
        const pastStart = new Date(
            Math.max(
                midnight.getTime() + 1000,
                now.getTime() - 2 * MS_PER_HOUR,
            ),
        );
        const pastEnd = new Date(now.getTime() - 1000);
        const lateStart = new Date(
            Math.max(midnight.getTime() + 1000, now.getTime() - MS_PER_MINUTE),
        );

        test.skip(
            dayKey(upcomingStart) !== dayKey(now),
            "No hour left today to create an upcoming lesson in this month and week",
        );
        test.skip(
            pastEnd.getTime() <= pastStart.getTime() ||
                lateStart.getTime() > now.getTime(),
            "No time earlier today to create past lessons in this month and week",
        );

        const token = uniqueToken();
        const member = await createUser();
        const jesse = await createUser(["coach"], "Jesse");
        const jesseApi = await openApi(playwright, baseURL, jesse.email);
        const planName = `E2E credits ${token}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 10,
            ptCreditsPerWeek: 0,
        });
        const priceId = await createPrice(planId, 8900, "month");

        await createSubscription(member.id, planId, {
            price: priceId,
            status: "active",
            currentPeriodEnd: new Date(
                now.getTime() + 10 * MS_PER_DAY,
            ).toISOString(),
            startedAt: amsterdamTime(
                local.year,
                local.month - 1,
                1,
                12,
                0,
            ).toISOString(),
        });

        const reason = "Een les inhalen";

        await createAdjustment(jesseApi, member.id, {
            amount: 1,
            date: now.toISOString(),
            reason,
        });
        await createAdjustment(jesseApi, member.id, {
            amount: -1,
            date: now.toISOString(),
        });
        await createAdjustment(jesseApi, member.id, {
            amount: 3,
            date: now.toISOString(),
            reason: "Bonus",
        });

        const upcomingId = await makeLesson(upcomingStart, {
            title: `E2E credits upcoming ${token}`,
            spots: 10,
        });

        await enroll(member.id, upcomingId, "assigned");

        const followedId = await makeLesson(pastStart, {
            title: `E2E credits gevolgd ${token}`,
            endDate: pastEnd.toISOString(),
            spots: 10,
        });

        await enroll(member.id, followedId, "assigned", {
            attendance: "present",
        });

        const absentId = await makeLesson(pastStart, {
            title: `E2E credits niet gekomen ${token}`,
            endDate: pastEnd.toISOString(),
            spots: 10,
        });

        await enroll(member.id, absentId, "assigned", {
            attendance: "absent",
        });

        const lateId = await makeLesson(lateStart, {
            title: `E2E credits te laat ${token}`,
            spots: 10,
        });
        const lateEnrollmentId = await enroll(member.id, lateId, "assigned");
        const lateCancel = await coach.patch(
            `/api/lesson-enrollments/${lateEnrollmentId}`,
            { data: { status: "cancelled" } },
        );

        expect(lateCancel.ok(), "PATCH late cancellation").toBeTruthy();

        const cancelledInTimeId = await makeLesson(pastStart, {
            title: `E2E credits op tijd afgemeld ${token}`,
            endDate: pastEnd.toISOString(),
            spots: 10,
        });
        const cancelledInTimeEnrollment = await enroll(
            member.id,
            cancelledInTimeId,
            "assigned",
        );
        const inTimeCancel = await coach.patch(
            `/api/lesson-enrollments/${cancelledInTimeEnrollment}`,
            {
                data: {
                    status: "cancelled",
                    cancelledAt: new Date(
                        pastStart.getTime() - 10 * MS_PER_MINUTE,
                    ).toISOString(),
                },
            },
        );

        expect(inTimeCancel.ok(), "PATCH in-time cancellation").toBeTruthy();

        const cancelledByGymId = await makeLesson(pastStart, {
            title: `E2E credits afgelast ${token}`,
            endDate: pastEnd.toISOString(),
            spots: 10,
            status: "cancelled",
            cancelReason: "Ziek",
        });

        await enroll(member.id, cancelledByGymId, "assigned");

        const openGymId = await makeLesson(pastStart, {
            title: `E2E credits open gym ${token}`,
            endDate: pastEnd.toISOString(),
            spots: 10,
            type: "open_gym",
        });

        await enroll(member.id, openGymId, "assigned");

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/ik");

        const credits = creditOverview(page);

        await expect(credits).toBeVisible();
        await expect(
            credits.getByRole("heading", {
                level: 3,
                name: new RegExp(
                    `^Groepslessen · ${formatMonthPeriod(now, now)}( \\d{4})?$`,
                ),
            }),
        ).toBeVisible();
        await expect(credits).toContainText("9 van 13 over");

        const items = credits.getByRole("listitem");

        // Five lines first, then the rest of the month.
        await expect(items).toHaveCount(5);
        await credits.getByRole("button", { name: /^Toon alle 8: / }).click();
        await expect(items).toHaveCount(8);
        await expect(
            credits.getByRole("button", { name: /^Toon alle/ }),
        ).toHaveCount(0);
        await expect(
            creditRow(credits, upcomingStart, "ingeschreven", now),
        ).toBeVisible();
        await expect(
            creditRow(credits, pastStart, "gevolgd", now),
        ).toBeVisible();
        await expect(
            creditRow(credits, pastStart, "niet gekomen", now),
        ).toBeVisible();
        await expect(
            creditRow(credits, lateStart, "te laat afgemeld", now),
        ).toBeVisible();

        const extra = items.filter({ hasText: "Extra credit van Jesse" });

        await expect(extra).toHaveCount(1);
        await expect(extra).toContainText(reason);
        await expect(extra).toContainText("+1");

        const fewer = items.filter({ hasText: "Credit minder (Jesse)" });

        await expect(fewer).toHaveCount(1);
        await expect(fewer).toContainText("−1");

        const extras = items.filter({ hasText: "Extra credits van Jesse" });

        await expect(extras).toHaveCount(1);
        await expect(extras).toContainText("+3");

        const planRow = items.filter({ hasText: "Van je abonnement" });

        await expect(planRow).toHaveCount(1);
        await expect(planRow).toContainText(planName);
        await expect(planRow).toContainText("+10");

        const texts: string[] = [];

        for (let index = 0; index < 8; index++) {
            texts.push(await items.nth(index).innerText());
        }

        const statusIndexes = [
            "· ingeschreven",
            "· gevolgd",
            "· niet gekomen",
            "· te laat afgemeld",
        ].map((status) => texts.findIndex((text) => text.includes(status)));
        const adjustmentIndexes = [
            "Extra credit van Jesse",
            "Credit minder (Jesse)",
            "Extra credits van Jesse",
        ].map((label) => texts.findIndex((text) => text.includes(label)));
        const planIndex = texts.findIndex((text) =>
            text.includes("Van je abonnement"),
        );

        expect(Math.max(...statusIndexes)).toBeLessThan(
            Math.min(...adjustmentIndexes),
        );
        expect(Math.max(...adjustmentIndexes)).toBeLessThan(planIndex);

        let sum = 0;

        for (const text of texts) {
            const match = /([+−-]\d+)/.exec(text);

            if (!match) throw new Error(`No amount in credit row: ${text}`);
            sum += Number(match[1]?.replace("−", "-"));
        }

        expect(sum).toBe(9);
    });

    test("Toon eerdere periodes adds a lesson of two months ago with its used line", async ({
        page,
    }) => {
        const now = new Date();
        const local = partsInTimeZone(now);
        const earlierDate = amsterdamTime(
            local.year,
            local.month - 2,
            15,
            12,
            0,
        );
        const member = await createUser();
        const planName = `E2E eerder ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 10,
            ptCreditsPerWeek: 0,
        });
        const priceId = await createPrice(planId, 8900, "month");

        await createSubscription(member.id, planId, {
            price: priceId,
            status: "active",
            currentPeriodEnd: new Date(
                now.getTime() + 10 * MS_PER_DAY,
            ).toISOString(),
            startedAt: amsterdamTime(
                local.year,
                local.month - 3,
                1,
                12,
                0,
            ).toISOString(),
        });

        const lessonId = await makeLesson(earlierDate, {
            title: `E2E les twee maanden geleden ${uniqueToken()}`,
            spots: 10,
        });

        await enroll(member.id, lessonId, "assigned");
        await openIk(page, member.email);

        const credits = creditOverview(page);
        const currentMonth = formatMonthPeriod(now, now);
        const earlierYear = partsInTimeZone(earlierDate).year;
        const earlierMonth = monthLong.format(earlierDate);
        const earlierHeading = new RegExp(
            `^Groepslessen · ${earlierMonth}( ${earlierYear})?$`,
        );
        const rowText = new RegExp(
            `^${escapeRegExp(`${formatCreditDate(earlierDate, now)} · gevolgd`)}$`,
            "i",
        );

        await expect(
            credits.getByRole("heading", {
                level: 3,
                name: new RegExp(`^Groepslessen · ${currentMonth}( \\d{4})?$`),
            }),
        ).toBeVisible();
        await expect(credits).toContainText("10 van 10 over");
        await expect(
            credits.getByRole("heading", { level: 3, name: earlierHeading }),
        ).toHaveCount(0);
        await expect(credits.getByText(rowText)).toHaveCount(0);

        const link = credits.getByRole("link", {
            name: "Toon eerdere periodes",
            exact: true,
        });

        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute(
            "href",
            /\/dashboard\/ik\?periodes=2$/,
        );
        await link.click();
        await expect(page).toHaveURL(/\/dashboard\/ik\?periodes=2$/);

        const creditsAfter = creditOverview(page);

        await expect(
            creditsAfter.getByRole("heading", {
                level: 3,
                name: earlierHeading,
            }),
        ).toBeVisible();
        await expect(creditsAfter.getByText(rowText)).toBeVisible();
        await expect(creditsAfter).toContainText("1 van 10 gebruikt");
        await expect(creditsAfter).toContainText("−1");
    });

    /** A member on a plan of 10 credits since two months ago, with a lesson followed last month. */
    const memberWithLastMonth = async () => {
        const now = new Date();
        const local = partsInTimeZone(now);
        const member = await createUser();
        const planName = `E2E vorig plan ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 10,
            ptCreditsPerWeek: 0,
        });
        const startedAt = amsterdamTime(local.year, local.month - 2, 1, 12);
        const subscriptionId = await createSubscription(member.id, planId, {
            startedAt: startedAt.toISOString(),
        });
        const lessonId = await makeLesson(
            amsterdamTime(local.year, local.month - 1, 15, 12),
            { title: `E2E les vorige maand ${uniqueToken()}`, spots: 10 },
        );

        await enroll(member.id, lessonId, "assigned");

        return { member, planId, planName, startedAt, subscriptionId };
    };

    const patchAsAdmin = async (path: string, data: object) => {
        const res = await admin.patch(path, { data });

        expect(res.ok(), `PATCH ${path}`).toBeTruthy();
    };

    const planHistoryOf = async (subscriptionId: number) => {
        const res = await admin.get(
            `/api/subscriptions/${subscriptionId}?depth=0`,
        );
        const { planHistory } = (await res.json()) as {
            planHistory: Array<{ from: string; plan: number; status: string }>;
        };

        return planHistory;
    };

    const openEarlierPeriods = async (page: Page, email: string) => {
        await openIk(page, email);
        await creditOverview(page)
            .getByRole("link", { name: "Toon eerdere periodes", exact: true })
            .click();
        await expect(page).toHaveURL(/periodes=2$/);

        return creditOverview(page);
    };

    test("after a switch of plan, last month keeps the plan and credits of then", async ({
        page,
    }) => {
        const { member, planId, planName, startedAt, subscriptionId } =
            await memberWithLastMonth();
        const nextName = `E2E nieuw plan ${uniqueToken()}`;
        const nextId = await createPlan({
            name: nextName,
            groupCreditsPerMonth: 4,
            ptCreditsPerWeek: 0,
        });

        // What a request sends as history is ignored, and saving without a change adds nothing.
        await patchAsAdmin(`/api/subscriptions/${subscriptionId}`, {
            plan: nextId,
            planHistory: [],
        });
        await patchAsAdmin(`/api/subscriptions/${subscriptionId}`, {
            notes: "Overgestapt",
        });

        const history = await planHistoryOf(subscriptionId);

        expect(history.map(({ plan, status }) => [plan, status])).toEqual([
            [planId, "active"],
            [nextId, "active"],
        ]);
        expect(new Date(history[0]?.from ?? "")).toEqual(startedAt);

        const credits = await openEarlierPeriods(page, member.email);

        await expect(credits).toContainText("4 van 4 over");
        await expect(credits).toContainText("1 van 10 gebruikt");
        await expect(credits.getByText(nextName)).toHaveCount(1);
        await expect(credits.getByText(planName)).toHaveCount(1);

        const refused = await admin.delete(`/api/subscription-plans/${planId}`);

        expect(refused.status(), "DELETE a plan in a history").toBe(400);
    });

    test("changing a plan's credits leaves last month as it was", async ({
        page,
    }) => {
        const { member, planId } = await memberWithLastMonth();

        await patchAsAdmin(`/api/subscription-plans/${planId}`, {
            groupCreditsPerMonth: 12,
        });

        const credits = await openEarlierPeriods(page, member.email);

        await expect(credits).toContainText("12 van 12 over");
        await expect(credits).toContainText("1 van 10 gebruikt");
    });

    for (const status of ["paused", "canceled"] as const) {
        test(`a subscription that is ${status} now still gave its credits last month`, async ({
            page,
        }) => {
            const { member, planName, subscriptionId } =
                await memberWithLastMonth();

            await patchAsAdmin(`/api/subscriptions/${subscriptionId}`, {
                status,
            });

            const history = await planHistoryOf(subscriptionId);

            expect(history.map((entry) => entry.status)).toEqual([
                "active",
                status,
            ]);

            const credits = await openEarlierPeriods(page, member.email);

            await expect(credits).toContainText("1 van 10 gebruikt");
            await expect(credits.getByText(planName)).toHaveCount(1);
        });
    }

    test("a PT lesson of this week shows in Personal training week N, and a plan without price has no price line", async ({
        page,
    }) => {
        const now = new Date();
        const today = dayKey(now);
        const week = getWeek(now);
        const day = week.days[0].key < today ? week.days[0] : week.days[6];
        const dayParts = partsInTimeZone(day.date);
        const start = amsterdamTime(
            dayParts.year,
            dayParts.month,
            dayParts.day,
            12,
            0,
        );
        const end = new Date(start.getTime() + MS_PER_HOUR);
        const isOver = end.getTime() <= now.getTime();
        const member = await createUser();
        const planName = `E2E PT ${uniqueToken()}`;
        const planId = await createPlan({
            name: planName,
            groupCreditsPerMonth: 0,
            ptCreditsPerWeek: 2,
        });

        await createSubscription(member.id, planId, {
            status: "active",
            currentPeriodEnd: new Date(
                now.getTime() + 10 * MS_PER_DAY,
            ).toISOString(),
        });

        const lessonId = await makeLesson(start, {
            title: `E2E PT les ${uniqueToken()}`,
            type: "pt",
            status: "closed",
            spots: 10,
        });

        await enroll(member.id, lessonId, "assigned");
        await openIk(page, member.email);

        const card = planCard(page, planName);

        await expect(card).not.toContainText("€");

        const credits = creditOverview(page);
        const weekKey = getWeek(start).key;
        const weekNumber = Number(weekKey.split("-W")[1]);

        await expect(
            credits.getByRole("heading", {
                level: 3,
                name: new RegExp(
                    `^Personal training · week ${weekNumber}(, \\d{4})?$`,
                ),
            }),
        ).toBeVisible();
        await expect(credits).toContainText("1 van 2 over");
        await expect(
            creditRow(credits, start, isOver ? "gevolgd" : "ingeschreven", now),
        ).toBeVisible();

        const planRow = credits
            .getByRole("listitem")
            .filter({ hasText: "Van je abonnement" });

        await expect(planRow).toContainText(planName);
        await expect(planRow).toContainText("+2");
    });

    test("account shows name and email; password errors, change keeps this session, ends another and cancel goes back", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const member = await createUser(["user"], "Lid");

        await openIk(page, member.email);

        const main = page.locator("main");
        const account = region(page, "Account");

        await expect(account).toBeVisible();
        await expect(account.getByText("Naam", { exact: true })).toBeVisible();
        await expect(
            account.getByText(member.name, { exact: true }),
        ).toBeVisible();
        await expect(
            account.getByText("E-mailadres", { exact: true }),
        ).toBeVisible();
        await expect(
            account.getByText(member.email, { exact: true }),
        ).toBeVisible();
        await expect(
            account.getByText(
                "Klopt je naam of e-mailadres niet? Geef het door aan je coach.",
                { exact: true },
            ),
        ).toBeVisible();

        const changeLink = account.getByRole("link", {
            name: "Wachtwoord Wijzigen",
        });

        await expect(changeLink).toHaveAttribute(
            "href",
            "/dashboard/ik/wachtwoord",
        );
        await changeLink.click();
        await expect(page).toHaveURL(/\/dashboard\/ik\/wachtwoord$/);
        await expect(
            main.getByRole("heading", {
                level: 1,
                name: "Wachtwoord wijzigen",
            }),
        ).toBeVisible();

        const back = main.getByRole("link", { name: "Ik", exact: true });

        await expect(back).toHaveAttribute("href", "/dashboard/ik");

        const cancel = main.getByRole("link", {
            name: "Annuleren",
            exact: true,
        });

        await expect(cancel).toHaveAttribute("href", "/dashboard/ik");
        await cancel.click();
        await expect(page).toHaveURL(/\/dashboard\/ik$/);
        await main.getByRole("link", { name: "Wachtwoord Wijzigen" }).click();
        await expect(page).toHaveURL(/\/dashboard\/ik\/wachtwoord$/);

        const current = main.getByLabel("Huidig wachtwoord", {
            exact: true,
        });
        const next = main.getByLabel("Nieuw wachtwoord", { exact: true });
        const save = main.getByRole("button", {
            name: "Opslaan",
            exact: true,
        });
        const alert = (text: string) =>
            main.getByRole("alert").filter({ hasText: text });
        const newPassword = "Nieuw-e2e-wachtwoord-3";
        const secondSession = await openApi(playwright, baseURL, member.email);

        await next.fill(newPassword);
        await save.click();
        await expect(alert("Vul je huidige wachtwoord in.")).toBeVisible();
        await expect(next).toHaveValue(newPassword);

        await current.fill(E2E_PASSWORD);
        await next.fill("kort");
        await save.click();
        await expect(
            alert("Kies een wachtwoord van minimaal 8 tekens."),
        ).toBeVisible();
        await expect(current).toHaveValue(E2E_PASSWORD);
        await expect(next).toHaveValue("kort");

        await current.fill("fout-wachtwoord");
        await next.fill(newPassword);
        await save.click();
        await expect(alert("Dit is niet je huidige wachtwoord.")).toBeVisible();
        await expect(current).toHaveValue("fout-wachtwoord");
        await expect(next).toHaveValue(newPassword);

        await current.fill(E2E_PASSWORD);
        await next.fill(newPassword);
        await save.click();

        const status = main
            .getByRole("status")
            .filter({ hasText: "Je wachtwoord is gewijzigd." });

        await expect(status).toBeVisible();
        await expect(status).toContainText("Je wachtwoord is gewijzigd.");
        expect(
            await page.evaluate(() => {
                const statusElement = Array.from(
                    document.querySelectorAll('[role="status"]'),
                ).find((element) =>
                    element.textContent?.includes(
                        "Je wachtwoord is gewijzigd.",
                    ),
                );

                return Boolean(
                    statusElement &&
                    document.activeElement?.contains(statusElement),
                );
            }),
        ).toBe(true);
        await expect(
            main.getByLabel("Nieuw wachtwoord", { exact: true }),
        ).toHaveCount(0);

        const backToMe = main.getByRole("link", {
            name: "Terug naar Ik",
            exact: true,
        });

        await expect(backToMe).toHaveAttribute("href", "/dashboard/ik");

        const meRes = await page.request.get("/api/users/me", {
            headers: { origin: baseURL ?? "" },
        });

        expect(meRes.ok(), "GET /api/users/me in this session").toBeTruthy();
        const meBody = (await meRes.json()) as {
            user?: { email?: string } | null;
        };

        expect(meBody.user?.email).toBe(member.email);

        const secondRes = await secondSession.get("/api/users/me");

        expect(secondRes.ok()).toBeTruthy();
        const secondBody = (await secondRes.json()) as { user?: unknown };

        expect(secondBody.user).toBeNull();

        const oldLogin = await newRequest(playwright, baseURL);

        try {
            const oldRes = await loginWithPassword(
                oldLogin,
                member.email,
                E2E_PASSWORD,
            );

            expect(oldRes.status()).toBe(401);
        } finally {
            await oldLogin.dispose();
        }

        const newLogin = await newRequest(playwright, baseURL);

        try {
            const newRes = await loginWithPassword(
                newLogin,
                member.email,
                newPassword,
            );

            expect(newRes.status()).toBe(200);
        } finally {
            await newLogin.dispose();
        }

        await backToMe.click();
        await expect(page).toHaveURL(/\/dashboard\/ik$/);
        await expect(
            main.getByRole("heading", { level: 1, name: "Ik", exact: true }),
        ).toBeVisible();
    });

    test("an admin must also enter the right current password to change it", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const adminUser = await createUser(["admin"], "Beheer");

        await loginViaApi(page.request, adminUser.email);
        await page.goto("/dashboard/ik/wachtwoord");

        const main = page.locator("main");

        await expect(
            main.getByRole("heading", {
                level: 1,
                name: "Wachtwoord wijzigen",
            }),
        ).toBeVisible();

        await main
            .getByLabel("Huidig wachtwoord", { exact: true })
            .fill("fout-wachtwoord");
        await main
            .getByLabel("Nieuw wachtwoord", { exact: true })
            .fill("Nieuw-admin-wachtwoord-4");
        await main
            .getByRole("button", { name: "Opslaan", exact: true })
            .click();

        await expect(
            main
                .getByRole("alert")
                .filter({ hasText: "Dit is niet je huidige wachtwoord." }),
        ).toBeVisible();

        const visitor = await newRequest(playwright, baseURL);

        try {
            const res = await loginWithPassword(
                visitor,
                adminUser.email,
                E2E_PASSWORD,
            );

            expect(res.status()).toBe(200);
        } finally {
            await visitor.dispose();
        }
    });

    test("the language chip changes the heading at once, saves the account language and switches back", async ({
        page,
    }) => {
        const member = await createUser();

        await openIk(page, member.email);

        const main = page.locator("main");
        const languageRegion = region(page, "Taal");
        const group = languageRegion.getByRole("group", {
            name: "Taal",
            exact: true,
        });
        const dutch = group.getByRole("button", {
            name: "Nederlands",
            exact: true,
        });
        const english = group.getByRole("button", {
            name: "English",
            exact: true,
        });

        await expect(dutch).toHaveAttribute("aria-pressed", "true");
        await expect(english).toHaveAttribute("aria-pressed", "false");
        await english.click();
        await expect(
            main.getByRole("heading", { level: 1, name: "Me", exact: true }),
        ).toBeVisible();
        await expect
            .poll(async () => {
                const res = await admin.get(`/api/users/${member.id}?depth=0`);
                const body = (await res.json()) as { language?: string };

                return body.language;
            })
            .toBe("en");
        await expect(
            page.getByRole("button", { name: "English", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await page
            .getByRole("button", { name: "Nederlands", exact: true })
            .click();
        await expect(
            main.getByRole("heading", { level: 1, name: "Ik", exact: true }),
        ).toBeVisible();
        await expect
            .poll(async () => {
                const res = await admin.get(`/api/users/${member.id}?depth=0`);
                const body = (await res.json()) as { language?: string };

                return body.language;
            })
            .toBe("nl");
        await expect(
            page.getByRole("button", { name: "Nederlands", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
    });

    test("at 360px Ik and Wachtwoord wijzigen don't overflow horizontally", async ({
        page,
    }) => {
        const member = await createUser();
        const token = uniqueToken();
        const now = new Date();
        const today = partsInTimeZone(now);
        const planId = await createPlan({
            name: `E2E abonnement met een lange naam ${token}`,
            groupCreditsPerMonth: 9,
            ptCreditsPerWeek: 2,
        });
        const priceId = await createPrice(planId, 8950, "month");

        await createSubscription(member.id, planId, {
            price: priceId,
            status: "active",
            currentPeriodEnd: amsterdamTime(
                today.year,
                today.month,
                today.day + 10,
                12,
                0,
            ).toISOString(),
            startedAt: amsterdamTime(
                today.year - 1,
                3,
                15,
                12,
                0,
            ).toISOString(),
        });
        await loginViaApi(page.request, member.email);
        await page.setViewportSize({ width: 360, height: 780 });
        await page.goto("/dashboard/ik");

        const main = page.locator("main");

        await expect(
            main.getByRole("heading", { level: 1, name: "Ik", exact: true }),
        ).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await page.goto("/dashboard/ik/wachtwoord");
        await expect(
            main.getByRole("heading", {
                level: 1,
                name: "Wachtwoord wijzigen",
            }),
        ).toBeVisible();
        await expectNoHorizontalOverflow(page);
    });
});

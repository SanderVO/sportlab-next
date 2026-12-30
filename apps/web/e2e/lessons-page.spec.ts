import {
    expect,
    test,
    type APIRequestContext,
    type Page,
} from "@playwright/test";

import { E2E_PASSWORD, HOUR, USERS, loginViaApi } from "./fixtures";
import {
    createEnrollment,
    createLesson,
    memberId,
    openContext,
} from "./lessonHelpers";
import {
    getWeek,
    shiftWeek,
    type Week,
    type WeekDay,
} from "../src/memberZone/calendar";

type IdDoc = { id: number };
type ListBody<T> = { docs: T[] };
type EnrollmentDoc = { id: number; user: number; status: string };
type MarkerWindow = Window & { lessonsPageMarker?: number };

type Resources = {
    lessonIds: number[];
    adjustmentIds: number[];
    planIds: number[];
    subscriptionIds: number[];
    userIds: number[];
};

const uniqueToken = () =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const escapeRegExp = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A week a few weeks ahead, so a crossing week or clock never matters. */
const futureWeek = (weeks: number): Week =>
    shiftWeek(getWeek(new Date()), weeks);

/** 18:00 (or another hour) on a local Amsterdam day of the week. */
const atHour = (day: WeekDay, hour: number): Date =>
    new Date(day.date.getTime() + hour * HOUR * 1000);

const dayLabel = (day: WeekDay): string => {
    const formatted = new Intl.DateTimeFormat("nl-NL", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Europe/Amsterdam",
    }).format(day.date);

    return `${formatted.charAt(0).toUpperCase()}${formatted.slice(1)}`;
};

const lessonsUrl = (week: Week, day: WeekDay): string =>
    `/dashboard/lessen?week=${week.key}&dag=${day.dayParam}`;

const dayButton = (page: Page, day: WeekDay) =>
    page.getByRole("group", { name: "Kies een dag" }).getByRole("button", {
        name: new RegExp(`^${escapeRegExp(dayLabel(day))},`),
    });

const lessonCard = (page: Page, title: string) =>
    page.locator("#rooster").getByRole("listitem").filter({ hasText: title });

const truthy = <T>(value: T | null | undefined, message: string): T => {
    if (value === null || value === undefined) {
        throw new Error(message);
    }

    return value;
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

test.describe("Lessen and lesson page", () => {
    let admin: APIRequestContext;
    let coach: APIRequestContext;
    let member: APIRequestContext;
    let userId: number;
    let resources: Resources;

    test.beforeEach(async ({ playwright, baseURL }) => {
        resources = {
            lessonIds: [],
            adjustmentIds: [],
            planIds: [],
            subscriptionIds: [],
            userIds: [],
        };
        admin = await openContext(playwright, baseURL);
        coach = await openContext(playwright, baseURL);
        member = await openContext(playwright, baseURL);
        await loginViaApi(admin, USERS.admin.email);
        await loginViaApi(coach, USERS.coach.email);
        await loginViaApi(member, USERS.member.email);
        userId = await memberId(member);
    });

    test.afterEach(async () => {
        try {
            for (const lessonId of resources.lessonIds) {
                // Enrolling creates an exercise log, which keeps the lesson from being deleted.
                await remove(
                    coach,
                    `/api/lesson-exercise-tracking?where[lesson][equals]=${lessonId}&limit=200`,
                );
                const res = await coach.get(
                    `/api/lesson-enrollments?where[lesson][equals]=${lessonId}&limit=200&depth=0`,
                );

                expect(
                    res.ok(),
                    `GET enrollments of lesson ${lessonId}`,
                ).toBeTruthy();
                const { docs } = (await res.json()) as ListBody<IdDoc>;

                for (const doc of docs) {
                    await remove(coach, `/api/lesson-enrollments/${doc.id}`);
                }
                await remove(coach, `/api/lessons/${lessonId}`);
            }
            for (const adjustmentId of resources.adjustmentIds) {
                await remove(admin, `/api/credit-adjustments/${adjustmentId}`);
            }
            for (const subscriptionId of resources.subscriptionIds) {
                await remove(admin, `/api/subscriptions/${subscriptionId}`);
            }
            for (const planId of resources.planIds) {
                await remove(admin, `/api/subscription-plans/${planId}`);
            }
            for (const otherUserId of resources.userIds) {
                await remove(admin, `/api/users/${otherUserId}`);
            }
        } finally {
            await admin.dispose();
            await coach.dispose();
            await member.dispose();
        }
    });

    const makeLesson = async (
        startDate: Date,
        data: Record<string, unknown>,
    ) => {
        const id = await createLesson(coach, startDate, data);

        resources.lessonIds.push(id);

        return id;
    };

    const addGroupCredit = async (
        amount: number,
        date: Date,
    ): Promise<void> => {
        const id = await postId(admin, "/api/credit-adjustments", {
            user: userId,
            creditType: "group",
            amount,
            date: date.toISOString(),
        });

        resources.adjustmentIds.push(id);
    };

    const addGroupSubscription = async (
        credits: number,
        token: string,
    ): Promise<void> => {
        const planId = await postId(admin, "/api/subscription-plans", {
            name: `E2E lesplan ${token}`,
            groupCreditsPerMonth: credits,
            ptCreditsPerWeek: 0,
            active: true,
        });

        resources.planIds.push(planId);
        const subscriptionId = await postId(admin, "/api/subscriptions", {
            user: userId,
            plan: planId,
            status: "active",
        });

        resources.subscriptionIds.push(subscriptionId);
    };

    const createOtherMember = async (token: string): Promise<number> => {
        const id = await postId(admin, "/api/users", {
            email: `lessons-other-${token}@example.test`,
            password: E2E_PASSWORD,
            firstName: "Ander",
            lastName: "Lid",
            roles: ["user"],
            status: "active",
        });

        resources.userIds.push(id);

        return id;
    };

    const enrollmentStatus = async (
        lessonId: number,
    ): Promise<string | undefined> => {
        const res = await coach.get(
            `/api/lesson-enrollments?where[lesson][equals]=${lessonId}&limit=100&depth=0`,
        );

        expect(res.ok(), `GET enrollments of lesson ${lessonId}`).toBeTruthy();
        const { docs } = (await res.json()) as ListBody<EnrollmentDoc>;

        return docs.find((doc) => doc.user === userId)?.status;
    };

    const readCreditLine = async (
        page: Page,
    ): Promise<{ left: number; total: number }> => {
        const line = page
            .locator("[data-lesson-action]")
            .getByText(/Je hebt nog \d+ van \d+ groepscredits/);

        await expect(line).toBeVisible();
        const text = await line.innerText();
        const match = /Je hebt nog (\d+) van (\d+) groepscredits/.exec(text);

        truthy(match, `lesson credit line: ${text}`);

        return {
            left: Number(truthy(match?.[1], "credit left")),
            total: Number(truthy(match?.[2], "credit total")),
        };
    };

    test("the timetable opens the week and day in the URL, switches days, survives reload and changes week", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(4);
        const tuesday = week.days[1];
        const thursday = week.days[3];
        const tuesdayTitle = `E2E les dinsdag ${token}`;
        const thursdayTitle = `E2E les donderdag ${token}`;

        await makeLesson(atHour(tuesday, 18), {
            title: tuesdayTitle,
            spots: 10,
        });
        await makeLesson(atHour(thursday, 18), {
            title: thursdayTitle,
            spots: 10,
        });
        await loginViaApi(page.request, USERS.member.email);
        await page.goto(lessonsUrl(week, tuesday));

        await expect(lessonCard(page, tuesdayTitle)).toBeVisible();
        await expect(lessonCard(page, thursdayTitle)).toBeHidden();
        await expect(dayButton(page, tuesday)).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        await dayButton(page, thursday).click();
        await expect(lessonCard(page, thursdayTitle)).toBeVisible();
        await expect(lessonCard(page, tuesdayTitle)).toBeHidden();
        await expect(dayButton(page, thursday)).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        await expect
            .poll(() => new URL(page.url()).searchParams.get("week"))
            .toBe(week.key);
        await expect
            .poll(() => new URL(page.url()).searchParams.get("dag"))
            .toBe(thursday.dayParam);

        await page.reload();
        await expect(lessonCard(page, thursdayTitle)).toBeVisible();
        await expect(dayButton(page, thursday)).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        const nextWeek = shiftWeek(week, 1);

        await page.getByRole("link", { name: "Volgende week" }).click();
        await expect
            .poll(() => new URL(page.url()).searchParams.get("week"))
            .toBe(nextWeek.key);
        await page.getByRole("link", { name: "Vorige week" }).click();
        await expect
            .poll(() => new URL(page.url()).searchParams.get("week"))
            .toBe(week.key);

        await page.goto("/dashboard/lessen?week=x&dag=y");
        await expect(
            page.getByRole("heading", { name: "Lessen", level: 1 }),
        ).toBeVisible();
        await expect(page.locator("#rooster")).toBeVisible();
        await expect(
            page
                .getByRole("group", { name: "Kies een dag" })
                .getByRole("button"),
        ).toHaveCount(7);
    });

    test("booking from a card enrolls without a reload and spends one group credit", async ({
        page,
        context,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(5);
        const day = week.days[0];
        const bookingStart = atHour(day, 18);
        const title = `E2E boeken ${token}`;
        const probeTitle = `E2E proefles ${token}`;
        const lessonId = await makeLesson(bookingStart, {
            title,
            spots: 10,
        });
        const probeId = await makeLesson(atHour(day, 20), {
            title: probeTitle,
            spots: 10,
        });

        await addGroupCredit(10, bookingStart);
        await loginViaApi(page.request, USERS.member.email);
        await page.goto(lessonsUrl(week, day));

        const card = lessonCard(page, title);

        await expect(card).toBeVisible();
        // The other lesson's page shows what is left of the same month's credits.
        const probe = await context.newPage();

        await probe.goto(`/dashboard/lessen/${probeId}`);
        const lineBefore = await readCreditLine(probe);

        await page.evaluate(() => {
            (window as MarkerWindow).lessonsPageMarker = 1;
        });
        await card.getByRole("button", { name: /^Inschrijven:/ }).click();
        await expect(
            card.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByRole("button", { name: /^Inschrijven:/ }),
        ).toHaveCount(0);
        expect(
            await page.evaluate(
                () => (window as MarkerWindow).lessonsPageMarker,
            ),
        ).toBe(1);
        await expect(page).toHaveURL(
            new RegExp(`/dashboard/lessen\\?week=${week.key}`),
        );

        const enrolled = page.getByRole("region", { name: "Ingeschreven" });

        await expect(enrolled).toBeVisible();
        // Behind "Toon alle" when the member has more than three bookings.
        await expect(
            enrolled.getByRole("link", {
                name: title,
                exact: true,
                includeHidden: true,
            }),
        ).toHaveCount(1);

        await probe.reload();
        const lineAfter = await readCreditLine(probe);

        expect(lineAfter.total).toBe(lineBefore.total);
        expect(lineAfter.left).toBe(lineBefore.left - 1);

        await probe.close();
        expect(await enrollmentStatus(lessonId)).toBe("assigned");
    });

    test("Ingeschreven shows three lessons on a wide screen and the rest on request", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(9);

        for (const day of week.days.slice(0, 4)) {
            const lessonId = await makeLesson(atHour(day, 18), {
                title: `E2E ${day.dayParam} ${token}`,
                spots: 10,
            });

            await createEnrollment(coach, userId, lessonId, "assigned");
        }
        await loginViaApi(page.request, USERS.member.email);
        await page.goto("/dashboard/lessen");

        const enrolled = page.getByRole("region", { name: "Ingeschreven" });
        const last = enrolled.getByRole("link", {
            name: `E2E ${week.days[3].dayParam} ${token}`,
            exact: true,
        });

        await expect(enrolled.getByRole("listitem")).toHaveCount(3);
        await expect(last).toBeHidden();
        await enrolled.getByRole("button", { name: /^Toon alle \d+$/ }).click();
        await expect(last).toBeVisible();
        await enrolled.getByRole("button", { name: "Toon minder" }).click();
        await expect(last).toBeHidden();
    });

    test("a full lesson can be joined from its card and left again on the lesson page", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(6);
        const day = week.days[0];
        const title = `E2E volle les ${token}`;
        const lessonId = await makeLesson(atHour(day, 18), {
            title,
            spots: 1,
        });
        const otherId = await createOtherMember(token);

        await createEnrollment(coach, otherId, lessonId, "assigned");
        await loginViaApi(page.request, USERS.member.email);
        await page.goto(lessonsUrl(week, day));

        const card = lessonCard(page, title);
        const joinButton = card.getByRole("button", {
            name: /^Op wachtlijst:/,
        });

        await expect(joinButton).toBeVisible();
        await joinButton.click();
        await expect(
            card.getByText("Wachtlijst · 1e", { exact: true }),
        ).toBeVisible();
        await expect(
            card.getByRole("button", { name: /^Op wachtlijst:/ }),
        ).toHaveCount(0);

        await card.getByRole("link", { name: title, exact: true }).click();
        await expect(page).toHaveURL(
            new RegExp(`/dashboard/lessen/${lessonId}$`),
        );
        const action = page.locator("[data-lesson-action]");

        await expect(
            action.getByText("Wachtlijst · 1e", { exact: true }),
        ).toBeVisible();
        await action
            .getByRole("button", { name: "Van de wachtlijst af" })
            .click();
        await expect(
            action.getByText("Wachtlijst · 1e", { exact: true }),
        ).toHaveCount(0);
        await expect(
            action.getByRole("button", { name: "Op wachtlijst", exact: true }),
        ).toBeVisible();
        expect(await enrollmentStatus(lessonId)).toBe("cancelled");
    });

    test("cancelling on the lesson page keeps the booking on Terug and cancels on Meld me af", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(7);
        const day = week.days[0];
        const start = atHour(day, 18);
        const title = `E2E afmelden ${token}`;
        const lessonId = await makeLesson(start, { title, spots: 10 });

        await addGroupCredit(2, start);
        await createEnrollment(coach, userId, lessonId, "assigned");
        await loginViaApi(page.request, USERS.member.email);
        await page.goto(`/dashboard/lessen/${lessonId}`);

        const action = page.locator("[data-lesson-action]");

        await expect(
            action.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await action.getByRole("button", { name: "Afmelden" }).click();

        const dialog = page.getByRole("dialog");

        await expect(dialog).toBeVisible();
        await expect(
            dialog.getByRole("heading", { name: "Afmelden voor deze les?" }),
        ).toBeVisible();
        await dialog.getByRole("button", { name: "Terug" }).click();
        await expect(dialog).toBeHidden();
        await expect(
            action.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect(
            action.getByRole("button", { name: "Afmelden" }),
        ).toBeVisible();
        expect(await enrollmentStatus(lessonId)).toBe("assigned");

        await action.getByRole("button", { name: "Afmelden" }).click();
        await expect(dialog).toBeVisible();
        await dialog.getByRole("button", { name: "Meld me af" }).click();
        await expect(dialog).toBeHidden();
        await expect(
            action.getByText("Ingeschreven", { exact: true }),
        ).toHaveCount(0);
        await expect(
            action.getByRole("button", { name: "Inschrijven", exact: true }),
        ).toBeVisible();
        expect(await enrollmentStatus(lessonId)).toBe("cancelled");
    });

    test("without group credits the booking is refused but open gym can still be booked", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(8);
        const day = week.days[0];
        const usedTitle = `E2E gebruikt ${token}`;
        const groupTitle = `E2E geen credits ${token}`;
        const openTitle = `E2E open gym ${token}`;

        await addGroupSubscription(1, token);
        const usedId = await makeLesson(atHour(day, 16), {
            title: usedTitle,
            spots: 10,
        });

        await createEnrollment(coach, userId, usedId, "assigned");
        await makeLesson(atHour(day, 18), { title: groupTitle, spots: 10 });
        await makeLesson(atHour(day, 20), {
            title: openTitle,
            type: "open_gym",
            spots: 10,
        });
        await loginViaApi(page.request, USERS.member.email);
        await page.goto(lessonsUrl(week, day));

        const groupCard = lessonCard(page, groupTitle);
        const refused = groupCard.getByRole("button", {
            name: /^Geen groepscredits:/,
        });

        await expect(refused).toBeVisible();
        await expect(refused).toBeDisabled();
        await expect(refused).toHaveText("Geen groepscredits");

        const openCard = lessonCard(page, openTitle);

        await openCard.getByRole("button", { name: /^Inschrijven:/ }).click();
        await expect(
            openCard.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
    });

    test("a cancelled lesson shows the notice and reason without a booking button", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(6);
        const day = week.days[2];
        const reason = `Coach ziek ${token}`;
        const title = `E2E afgelast ${token}`;
        const lessonId = await makeLesson(atHour(day, 18), {
            title,
            status: "cancelled",
            cancelReason: reason,
            spots: 10,
        });

        await loginViaApi(page.request, USERS.member.email);
        const response = await page.goto(`/dashboard/lessen/${lessonId}`);

        expect(response?.status()).toBe(200);
        const action = page.locator("[data-lesson-action]");

        await expect(
            action.getByRole("heading", {
                name: "Deze les gaat niet door.",
                level: 2,
            }),
        ).toBeVisible();
        await expect(action.getByText(reason)).toBeVisible();
        await expect(action.getByRole("button")).toHaveCount(0);
    });

    test("unknown and malformed lesson ids give a 404 and signed-out visitors go to login", async ({
        page,
        context,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(4);
        const title = `E2E les ${token}`;
        const lessonId = await makeLesson(atHour(week.days[0], 18), {
            title,
            spots: 10,
        });

        await loginViaApi(page.request, USERS.member.email);
        for (const id of ["999999999", "abc", "0", "12abc"]) {
            const response = await page.goto(`/dashboard/lessen/${id}`);

            expect(response?.status(), `GET /dashboard/lessen/${id}`).toBe(404);
        }

        await context.clearCookies();
        await page.goto(`/dashboard/lessen/${lessonId}`);
        await expect(page).toHaveURL(/\/login$/);
    });

    test("on a phone the view switch works and 360px has no horizontal overflow", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(4);
        const day = week.days[1];
        const title = `E2E telefoonles met een lange titel voor de kaart ${token}`;
        const lessonId = await makeLesson(atHour(day, 18), {
            title,
            spots: 10,
        });

        await createEnrollment(coach, userId, lessonId, "assigned");
        await loginViaApi(page.request, USERS.member.email);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(lessonsUrl(week, day));

        const viewSwitch = page.getByRole("group", { name: "Weergave" });
        const roosterButton = viewSwitch.getByRole("button", {
            name: "Rooster",
            exact: true,
        });
        const mineButton = viewSwitch.getByRole("button", {
            name: "Mijn lessen",
            exact: true,
        });
        const rooster = page.locator("#rooster");
        const enrolled = page.getByRole("region", { name: "Ingeschreven" });

        await expect(roosterButton).toBeVisible();
        await expect(roosterButton).toHaveAttribute("aria-pressed", "true");
        await expect(rooster).toBeVisible();

        await mineButton.click();
        await expect(mineButton).toHaveAttribute("aria-pressed", "true");
        await expect(rooster).toBeHidden();
        await expect(enrolled).toBeVisible();
        await expect(
            enrolled.getByRole("link", { name: title, exact: true }),
        ).toBeVisible();

        await roosterButton.click();
        await expect(roosterButton).toHaveAttribute("aria-pressed", "true");
        await expect(rooster).toBeVisible();

        await page.setViewportSize({ width: 360, height: 780 });
        const overflow = () =>
            page.evaluate(
                () => document.documentElement.scrollWidth - window.innerWidth,
            );

        expect(await overflow()).toBeLessThanOrEqual(0);
        await mineButton.click();
        await expect(rooster).toBeHidden();
        expect(await overflow()).toBeLessThanOrEqual(0);
    });

    test("a coach sees the timetable without a credits card and can open a lesson", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(4);
        const day = week.days[2];
        const title = `E2E coachles ${token}`;
        const lessonId = await makeLesson(atHour(day, 18), {
            title,
            spots: 10,
        });

        await loginViaApi(page.request, USERS.coach.email);
        await page.goto(lessonsUrl(week, day));

        await expect(page.getByText("Je credits")).toHaveCount(0);
        // This coach has no bookings, so there is no Ingeschreven on a wide screen.
        await expect(
            page.getByRole("region", { name: "Ingeschreven" }),
        ).toBeHidden();
        await expect(
            page.getByRole("heading", { name: "Rooster", level: 2 }),
        ).toBeVisible();
        const card = lessonCard(page, title);

        await expect(card).toBeVisible();
        await expect(card).not.toContainText("credit");
        await card.getByRole("link", { name: title, exact: true }).click();
        await expect(page).toHaveURL(
            new RegExp(`/dashboard/lessen/${lessonId}$`),
        );
        await expect(
            page.getByRole("heading", { name: title, level: 1 }),
        ).toBeVisible();
    });

    test("a coach cannot join a lesson they give, but can join one of a colleague", async ({
        page,
    }) => {
        const token = uniqueToken();
        const week = futureWeek(4);
        const day = week.days[3];
        const ownTitle = `E2E eigen les ${token}`;
        const otherTitle = `E2E les van een ander ${token}`;
        const ownId = await makeLesson(atHour(day, 18), {
            title: ownTitle,
            spots: 10,
            coaches: [await memberId(coach)],
        });

        await makeLesson(atHour(day, 19), { title: otherTitle, spots: 10 });
        await loginViaApi(page.request, USERS.coach.email);
        await page.goto(lessonsUrl(week, day));

        const own = lessonCard(page, ownTitle);

        await expect(own).toContainText("Kan niet meedoen aan eigen les");
        await expect(own.getByRole("button")).toHaveCount(0);
        await expect(
            lessonCard(page, otherTitle).getByRole("button", {
                name: /^Inschrijven/,
            }),
        ).toBeVisible();

        await page.goto(`/dashboard/lessen/${ownId}`);
        const action = page.locator("[data-lesson-action]");

        await expect(action).toContainText(
            "Je geeft deze les zelf, dus je kunt niet meedoen.",
        );
        await expect(action.getByRole("button")).toHaveCount(0);
    });
});

import {
    expect,
    test,
    type APIRequestContext,
    type Page,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { E2E_PASSWORD, USERS, loginViaApi } from "./fixtures";
import { createLesson, openContext } from "./lessonHelpers";
import { dayKey } from "../src/memberZone/calendar";
import { partsInTimeZone } from "../src/utilities/creditPeriod";

type IdDoc = { id: number };
type ListBody<T> = { docs: T[]; totalDocs?: number };
type MeasurementDoc = {
    id: number;
    user: number | { id: number };
    measuredAt: string;
    height?: number | null;
    weight?: number | null;
    bodyFatPercentage?: number | null;
    muscleMass?: number | null;
    bmi?: number | null;
    visceralFat?: number | null;
};

type Resources = {
    lessonIds: number[];
    enrollmentIds: number[];
    userIds: number[];
};

type Playwright = PlaywrightWorkerArgs["playwright"];

const uniqueToken = () =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** A local Amsterdam date and time. */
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

/** A local Amsterdam day relative to today, at 10:00 by default. */
const relativeDay = (days: number, hour = 10, minute = 0): Date => {
    const today = partsInTimeZone(new Date());

    return amsterdamTime(
        today.year,
        today.month,
        today.day + days,
        hour,
        minute,
    );
};

const dayMonthLong = new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
});
const dayMonthShort = new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Amsterdam",
});
const numberFormat = new Intl.NumberFormat("nl-NL", {
    maximumFractionDigits: 1,
});

const withYear = (text: string, date: Date, now: Date): string => {
    const year = partsInTimeZone(date).year;

    return year === partsInTimeZone(now).year ? text : `${text} ${year}`;
};

const formatLongDate = (date: Date, now = new Date()): string =>
    withYear(dayMonthLong.format(date), date, now);

const formatShortDate = (date: Date): string => dayMonthShort.format(date);

const formatNumber = (value: number): string => numberFormat.format(value);

const formatChange = (
    amount: number,
    unit: string,
    since: Date,
    formatDate: (date: Date) => string,
): string =>
    `${formatNumber(amount).replace("-", "−")} ${unit} sinds ${formatDate(since)}`;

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

test.describe("Voortgang page", () => {
    let admin: APIRequestContext;
    let coach: APIRequestContext;
    let extraContexts: APIRequestContext[];
    let resources: Resources;

    test.beforeEach(async ({ playwright, baseURL }) => {
        resources = { lessonIds: [], enrollmentIds: [], userIds: [] };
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

    const createFreshUser = async () => {
        const token = uniqueToken();
        const email = `voortgang-${token}@example.test`;
        const id = await postId(admin, "/api/users", {
            email,
            password: E2E_PASSWORD,
            firstName: "Lid",
            // Unique: the name becomes the slug, which must be unique too.
            lastName: `Test ${token}`,
            roles: ["user"],
            status: "active",
            language: "nl",
        });

        resources.userIds.push(id);

        return { id, email };
    };

    const openMember = async (
        playwright: Playwright,
        baseURL: string | undefined,
        email: string,
    ) => {
        const api = await openContext(playwright, baseURL);

        extraContexts.push(api);
        await loginViaApi(api, email);

        return api;
    };

    const postMeasurement = async (
        api: APIRequestContext,
        data: Record<string, unknown>,
    ): Promise<number> => postId(api, "/api/health-measurements", data);

    const getMeasurements = async (userId: number) => {
        const res = await admin.get(
            `/api/health-measurements?where[user][equals]=${userId}&limit=50&depth=0`,
        );

        expect(res.ok(), "GET /api/health-measurements").toBeTruthy();

        return (await res.json()) as ListBody<MeasurementDoc>;
    };

    const getMeasurement = async (measurementId: number) => {
        const res = await admin.get(
            `/api/health-measurements/${measurementId}?depth=0`,
        );

        expect(res.ok(), `GET measurement ${measurementId}`).toBeTruthy();

        return (await res.json()) as MeasurementDoc;
    };

    const measurementExists = async (measurementId: number) => {
        const res = await admin.get(
            `/api/health-measurements/${measurementId}?depth=0`,
        );

        return res.status() === 200;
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

    test("the empty state adds a first measurement with a comma and height, and shows tiles, list, first measurement and BMI", async ({
        page,
    }) => {
        const member = await createFreshUser();

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/voortgang");

        const main = page.locator("main");

        await expect(
            main.getByRole("heading", { level: 1, name: "Voortgang" }),
        ).toBeVisible();
        await expect(region(page, "Laatste waarden")).toHaveCount(0);

        const measurements = region(page, "Metingen");

        await expect(
            measurements.getByText("Nog leeg, en dat is prima.", {
                exact: true,
            }),
        ).toBeVisible();
        await expect(measurements.getByText(/^[—–−-]$/)).toHaveCount(3);
        await measurements
            .getByRole("button", { name: "Meting toevoegen", exact: true })
            .click();
        await expect(
            main.getByRole("heading", { name: "Nieuwe meting" }),
        ).toBeVisible();
        await expect(main.getByRole("listitem")).toHaveCount(0);

        const today = new Date();
        const dateInput = main.getByLabel("Gemeten op", { exact: true });

        await expect(dateInput).toHaveValue(dayKey(today));
        await main.getByLabel("Gewicht", { exact: true }).fill("68,4");
        await main.getByLabel("Vetpercentage", { exact: true }).fill("24,1");
        await main.getByLabel("Spiermassa", { exact: true }).fill("50,5");
        await main
            .getByText("Meer waarden van je weegschaal", { exact: true })
            .click();
        await main.getByLabel("Lengte", { exact: true }).fill("175");
        await main
            .getByRole("button", { name: "Meting opslaan", exact: true })
            .click();

        await expect(
            main.getByRole("heading", { name: "Nieuwe meting" }),
        ).toHaveCount(0);

        const latest = region(page, "Laatste waarden");

        await expect(latest).toBeVisible();
        await expect(
            latest.getByText(
                `Laatste meting op ${formatLongDate(today, today)}`,
                { exact: true },
            ),
        ).toBeVisible();
        await expect(latest.getByText("68,4", { exact: true })).toBeVisible();
        await expect(latest.getByText("24,1", { exact: true })).toBeVisible();
        await expect(latest.getByText("50,5", { exact: true })).toBeVisible();
        await expect(
            latest.getByText("kg", { exact: true }).first(),
        ).toBeVisible();

        const rows = measurements.getByRole("listitem");

        await expect(rows).toHaveCount(1);
        await expect(rows.first()).toContainText(formatLongDate(today, today));
        await expect(rows.first()).toContainText("Eerste meting");
        await expect(rows.first()).toContainText("68,4 kg");

        const chips = measurements.getByRole("group", {
            name: "Welke waarde",
            exact: true,
        });

        await expect(
            chips.getByRole("button", { name: "Gewicht", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await expect(
            chips.getByRole("button", { name: "Vetpercentage", exact: true }),
        ).toBeVisible();
        await expect(
            chips.getByRole("button", { name: "Spiermassa", exact: true }),
        ).toBeVisible();
        await chips.getByRole("button", { name: "BMI", exact: true }).click();
        await expect(
            chips.getByRole("button", { name: "BMI", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await expect(rows).toHaveCount(1);
        await expect(rows.first()).toContainText("22,3");
        await expect(rows.first()).toContainText("Eerste meting");

        const { docs } = await getMeasurements(member.id);

        expect(docs).toHaveLength(1);
        const doc = docs[0];

        if (!doc) throw new Error("The measurement was not saved");

        expect(doc.measuredAt).toBeTruthy();
        expect(Number(doc.weight)).toBeCloseTo(68.4);
        expect(Number(doc.bodyFatPercentage)).toBeCloseTo(24.1);
        expect(Number(doc.muscleMass)).toBeCloseTo(50.5);
        expect(Number(doc.height)).toBe(175);
        expect(Number(doc.bmi)).toBeCloseTo(22.3);
        expect(
            Number(typeof doc.user === "object" ? doc.user.id : doc.user),
        ).toBe(member.id);
    });

    test("several measurements show newest first, the last-six trend, only measured chips and switch chips", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const member = await createFreshUser();
        const api = await openMember(playwright, baseURL, member.email);
        const now = new Date();
        const days = [-20, -18, -16, -14, -12, -10, -2];
        const weights = [70.2, 69.8, 69.4, 69, 68.8, 68.6, 68.4];

        for (let index = 0; index < days.length; index++) {
            const offset = days[index];

            if (offset === undefined) continue;

            await postMeasurement(api, {
                measuredAt: relativeDay(offset, 10, 0).toISOString(),
                weight: weights[index],
                ...(index === 0 ? { bodyFatPercentage: 21.1 } : {}),
                ...(offset === -14 ? { visceralFat: 10 } : {}),
                ...(offset === -2 ? { muscleMass: 50.2 } : {}),
            });
        }

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/voortgang");

        const latest = region(page, "Laatste waarden");

        await expect(latest).toBeVisible();
        await expect(
            latest.getByText(
                `Laatste meting op ${formatLongDate(relativeDay(-2, 10, 0), now)}`,
                { exact: true },
            ),
        ).toBeVisible();
        await expect(latest.getByText("68,4", { exact: true })).toBeVisible();
        await expect(
            latest.getByText(
                formatChange(
                    -0.2,
                    "kg",
                    relativeDay(-10, 10, 0),
                    formatShortDate,
                ),
                { exact: true },
            ),
        ).toBeVisible();

        const measurements = region(page, "Metingen");
        const chips = measurements.getByRole("group", {
            name: "Welke waarde",
            exact: true,
        });

        await expect(chips.getByRole("button")).toHaveCount(4);

        for (const name of [
            "Gewicht",
            "Vetpercentage",
            "Spiermassa",
            "Visceraal vet",
        ]) {
            await expect(
                chips.getByRole("button", { name, exact: true }),
            ).toBeVisible();
        }

        for (const name of [
            "BMI",
            "Botmassa",
            "Basaal metabolisme",
            "Metabole leeftijd",
            "Vochtpercentage",
        ]) {
            await expect(
                chips.getByRole("button", { name, exact: true }),
            ).toHaveCount(0);
        }

        const weightChip = chips.getByRole("button", {
            name: "Gewicht",
            exact: true,
        });

        await expect(weightChip).toHaveAttribute("aria-pressed", "true");

        const rows = measurements.getByRole("listitem");
        const sortedDays = [...days]
            .sort((a, b) => b - a)
            .map((offset) => relativeDay(offset, 10, 0));

        await expect(rows).toHaveCount(7);

        for (let index = 0; index < sortedDays.length; index++) {
            const date = sortedDays[index];

            if (!date) continue;
            await expect(rows.nth(index)).toContainText(
                formatLongDate(date, now),
            );
        }

        await expect(rows.first()).toContainText("68,4 kg");
        await expect(rows.first()).toContainText(
            formatChange(-0.2, "kg", relativeDay(-10, 10, 0), (date) =>
                formatLongDate(date, now),
            ),
        );
        await expect(rows.last()).toContainText("70,2 kg");
        await expect(rows.last()).toContainText("Eerste meting");

        const trend = `Gewicht daalt van 69,8 kg op ${formatLongDate(relativeDay(-18, 10, 0), now)} naar 68,4 kg op ${formatLongDate(relativeDay(-2, 10, 0), now)}`;

        await expect(
            measurements.getByRole("img", { name: trend }),
        ).toBeVisible();

        const bodyFatChip = chips.getByRole("button", {
            name: "Vetpercentage",
            exact: true,
        });

        await bodyFatChip.click();
        await expect(bodyFatChip).toHaveAttribute("aria-pressed", "true");
        await expect(weightChip).toHaveAttribute("aria-pressed", "false");
        await expect(measurements.getByRole("img")).toHaveCount(0);
        await expect(rows).toHaveCount(1);
        await expect(rows.first()).toContainText(
            formatLongDate(relativeDay(-20, 10, 0), now),
        );
        await expect(rows.first()).toContainText("21,1");
        await expect(rows.first()).toContainText("Eerste meting");

        await chips
            .getByRole("button", { name: "Spiermassa", exact: true })
            .click();
        await expect(measurements.getByRole("img")).toHaveCount(0);
        await expect(rows).toHaveCount(1);
        await expect(rows.first()).toContainText("50,2 kg");

        await chips
            .getByRole("button", { name: "Visceraal vet", exact: true })
            .click();
        await expect(measurements.getByRole("img")).toHaveCount(0);
        await expect(rows).toHaveCount(1);
        await expect(rows.first()).toContainText("10");

        await weightChip.click();
        await expect(weightChip).toHaveAttribute("aria-pressed", "true");
        await expect(rows).toHaveCount(7);
        await expect(measurements.getByRole("img")).toHaveCount(1);
    });

    test("validation keeps typed values, opens Meer waarden for its own errors and creates nothing", async ({
        page,
    }) => {
        const member = await createFreshUser();

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/voortgang");

        const main = page.locator("main");

        await region(page, "Metingen")
            .getByRole("button", { name: "Meting toevoegen", exact: true })
            .click();

        const save = main.getByRole("button", {
            name: "Meting opslaan",
            exact: true,
        });
        const weight = main.getByLabel("Gewicht", { exact: true });
        const dateInput = main.getByLabel("Gemeten op", { exact: true });
        const alert = (text: string) =>
            main.getByRole("alert").filter({ hasText: text });

        await save.click();
        await expect(alert("Vul minstens één waarde in.")).toBeVisible();

        await weight.fill("450");
        await save.click();
        await expect(
            alert("Vul een gewicht tussen 20 en 400 kg in."),
        ).toBeVisible();
        await expect(weight).toHaveValue("450");

        await weight.fill("abc");
        await save.click();
        await expect(
            alert("Vul een gewicht tussen 20 en 400 kg in."),
        ).toBeVisible();
        await expect(weight).toHaveValue("abc");

        await weight.fill("");
        const tomorrow = relativeDay(1, 12, 0);

        await dateInput.fill(dayKey(tomorrow));
        await weight.fill("70");
        await save.click();
        await expect(
            alert("Kies een datum die niet in de toekomst ligt."),
        ).toBeVisible();
        await expect(weight).toHaveValue("70");
        await expect(dateInput).toHaveValue(dayKey(tomorrow));

        await weight.fill("");
        await dateInput.fill(dayKey(new Date()));
        await main
            .getByText("Meer waarden van je weegschaal", { exact: true })
            .click();

        const details = main.locator("details").filter({
            hasText: "Meer waarden van je weegschaal",
        });

        await expect(details).toHaveJSProperty("open", true);
        await main.getByLabel("Lengte", { exact: true }).fill("175");
        await save.click();
        await expect(alert("Vul minstens één waarde in.")).toBeVisible();

        await main.getByLabel("Lengte", { exact: true }).fill("");
        await main.getByLabel("Vochtpercentage", { exact: true }).fill("95");
        await main
            .getByText("Meer waarden van je weegschaal", { exact: true })
            .click();
        await expect(details).toHaveJSProperty("open", false);
        await save.click();
        await expect(
            alert("Vul een vochtpercentage tussen 10 en 90% in."),
        ).toBeVisible();
        await expect(details).toHaveJSProperty("open", true);
        await expect(
            main.getByLabel("Vochtpercentage", { exact: true }),
        ).toHaveValue("95");

        const { docs, totalDocs } = await getMeasurements(member.id);

        expect(totalDocs ?? docs.length).toBe(0);
        expect(docs).toHaveLength(0);
    });

    test("changing a measurement updates BMI, clearing weight clears it, and delete asks first", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const member = await createFreshUser();
        const api = await openMember(playwright, baseURL, member.email);
        const measuredDate = relativeDay(-5, 10, 0);
        const measurementId = await postMeasurement(api, {
            measuredAt: measuredDate.toISOString(),
            height: 175,
            weight: 70,
            bodyFatPercentage: 20,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/voortgang");

        const main = page.locator("main");
        const measurements = region(page, "Metingen");
        const dateText = formatLongDate(measuredDate, new Date());
        const rowButton = () =>
            measurements
                .getByRole("button")
                .filter({ hasText: dateText })
                .first();

        await rowButton().click();
        await expect(
            main.getByRole("heading", { name: "Meting wijzigen" }),
        ).toBeVisible();
        await expect(main.getByLabel("Gewicht", { exact: true })).toHaveValue(
            /^70([.,]0)?$/,
        );
        await expect(main.getByLabel("Lengte", { exact: true })).toHaveValue(
            "175",
        );

        await main.getByLabel("Gewicht", { exact: true }).fill("75");
        await main
            .getByRole("button", { name: "Meting opslaan", exact: true })
            .click();
        await expect(
            main.getByRole("heading", { name: "Meting wijzigen" }),
        ).toHaveCount(0);

        let doc = await getMeasurement(measurementId);

        expect(Number(doc.weight)).toBe(75);
        expect(Number(doc.bmi)).toBeCloseTo(24.5);

        const chips = measurements.getByRole("group", {
            name: "Welke waarde",
            exact: true,
        });

        await chips.getByRole("button", { name: "BMI", exact: true }).click();
        await expect(
            chips.getByRole("button", { name: "BMI", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await expect(measurements.getByRole("listitem").first()).toContainText(
            "24,5",
        );

        await rowButton().click();
        await expect(
            main.getByRole("heading", { name: "Meting wijzigen" }),
        ).toBeVisible();
        await main.getByLabel("Gewicht", { exact: true }).fill("");
        await main
            .getByRole("button", { name: "Meting opslaan", exact: true })
            .click();
        await expect(
            main.getByRole("heading", { name: "Meting wijzigen" }),
        ).toHaveCount(0);

        doc = await getMeasurement(measurementId);
        expect(doc.weight ?? null).toBeNull();
        expect(doc.bmi ?? null).toBeNull();

        await page.reload();

        const measurementsAfter = region(page, "Metingen");

        await expect(
            measurementsAfter.getByRole("button", {
                name: "Gewicht",
                exact: true,
            }),
        ).toHaveCount(0);

        const bodyFatChip = measurementsAfter.getByRole("button", {
            name: "Vetpercentage",
            exact: true,
        });

        await bodyFatChip.click();
        await expect(bodyFatChip).toHaveAttribute("aria-pressed", "true");

        const bodyFatRow = measurementsAfter
            .getByRole("button")
            .filter({ hasText: dateText })
            .first();

        await expect(bodyFatRow).toBeVisible();
        await bodyFatRow.click();
        await expect(
            main.getByRole("heading", { name: "Meting wijzigen" }),
        ).toBeVisible();

        const deleteButton = main.getByRole("button", {
            name: "Meting verwijderen",
            exact: true,
        });
        const dialog = main.getByRole("dialog");

        await deleteButton.click();
        await expect(dialog).toBeVisible();
        await expect(
            dialog.getByRole("heading", { name: "Meting verwijderen?" }),
        ).toBeVisible();
        await dialog
            .getByRole("button", { name: "Terug", exact: true })
            .click();
        await expect(dialog).toBeHidden();
        expect(await measurementExists(measurementId)).toBe(true);

        await deleteButton.click();
        await expect(dialog).toBeVisible();
        await dialog
            .getByRole("button", { name: "Verwijderen", exact: true })
            .click();
        await expect(dialog).toBeHidden();
        await expect(
            main.getByRole("heading", { name: "Meting wijzigen" }),
        ).toHaveCount(0);
        await expect(
            region(page, "Metingen").getByText("Nog leeg, en dat is prima.", {
                exact: true,
            }),
        ).toBeVisible();
        await expect(region(page, "Laatste waarden")).toHaveCount(0);
        expect(await measurementExists(measurementId)).toBe(false);
    });

    test("12 measurements show 10 and then all 12 with Toon oudere metingen", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const member = await createFreshUser();
        const api = await openMember(playwright, baseURL, member.email);
        const now = new Date();
        const dates = Array.from({ length: 12 }, (_, index) =>
            relativeDay(-(index + 1), 10, 0),
        );

        for (let index = 0; index < dates.length; index++) {
            const date = dates[index];

            if (!date) continue;
            await postMeasurement(api, {
                measuredAt: date.toISOString(),
                weight: 60 + index,
            });
        }

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/voortgang");

        const measurements = region(page, "Metingen");
        const rows = measurements.getByRole("listitem");
        const newest = dates[0];
        const oldest = dates[11];

        if (!newest || !oldest) throw new Error("Missing measurement dates");

        await expect(rows).toHaveCount(10);
        await expect(rows.first()).toContainText(formatLongDate(newest, now));
        await expect(rows.first()).toContainText("60 kg");

        const olderButton = measurements.getByRole("button", {
            name: "Toon oudere metingen",
            exact: true,
        });

        await expect(olderButton).toBeVisible();
        await olderButton.click();
        await expect(rows).toHaveCount(12);
        await expect(rows.last()).toContainText(formatLongDate(oldest, now));
        await expect(rows.last()).toContainText("71 kg");
        await expect(rows.last()).toContainText("Eerste meting");
    });

    test("another member's measurements never show and cannot be changed through the API", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const member = await createFreshUser();
        const other = await createFreshUser();
        const memberApi = await openMember(playwright, baseURL, member.email);
        const otherApi = await openMember(playwright, baseURL, other.email);

        await postMeasurement(memberApi, {
            measuredAt: relativeDay(-2, 10, 0).toISOString(),
            weight: 70,
            bodyFatPercentage: 20,
            muscleMass: 50,
        });
        const otherMeasurementId = await postMeasurement(otherApi, {
            measuredAt: relativeDay(-1, 10, 0).toISOString(),
            weight: 199.9,
            bodyFatPercentage: 47.7,
            muscleMass: 77.7,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/voortgang");

        const main = page.locator("main");

        await expect(main).not.toContainText("199,9");
        await expect(main).not.toContainText("47,7");
        await expect(main).not.toContainText("77,7");
        await expect(region(page, "Laatste waarden")).toContainText("70");

        const patch = await memberApi.patch(
            `/api/health-measurements/${otherMeasurementId}`,
            { data: { weight: 60 } },
        );

        expect([403, 404]).toContain(patch.status());

        const del = await memberApi.delete(
            `/api/health-measurements/${otherMeasurementId}`,
        );

        expect([403, 404]).toContain(del.status());

        const doc = await getMeasurement(otherMeasurementId);

        expect(Number(doc.weight)).toBeCloseTo(199.9);
    });

    test("the logbook shows followed lessons, leaves out absent and cancelled ones, and shows 5 and then 5 more", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser();

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/voortgang");

        await expect(
            region(page, "Logboek").getByText("Nog geen lessen gevolgd.", {
                exact: true,
            }),
        ).toBeVisible();

        const followedTitle = `E2E logboek gevolgd ${token}`;
        const absentTitle = `E2E logboek niet gekomen ${token}`;
        const cancelledLessonTitle = `E2E logboek afgelast ${token}`;
        const cancelledEnrollmentTitle = `E2E logboek afgemeld ${token}`;
        const followedId = await makeLesson(relativeDay(-30, 18, 0), {
            title: followedTitle,
            spots: 10,
        });

        await enroll(member.id, followedId, "assigned", {
            attendance: "present",
        });

        const absentId = await makeLesson(relativeDay(-29, 18, 0), {
            title: absentTitle,
            spots: 10,
        });

        await enroll(member.id, absentId, "assigned", { attendance: "absent" });

        const cancelledLessonId = await makeLesson(relativeDay(-28, 18, 0), {
            title: cancelledLessonTitle,
            spots: 10,
            status: "cancelled",
            cancelReason: "Ziek",
        });

        await enroll(member.id, cancelledLessonId, "assigned");

        const cancelledEnrollmentId = await makeLesson(
            relativeDay(-27, 18, 0),
            { title: cancelledEnrollmentTitle, spots: 10 },
        );
        const enrollmentId = await enroll(
            member.id,
            cancelledEnrollmentId,
            "assigned",
        );
        const cancel = await coach.patch(
            `/api/lesson-enrollments/${enrollmentId}`,
            { data: { status: "cancelled" } },
        );

        expect(cancel.ok(), "PATCH cancelled enrollment").toBeTruthy();

        await page.reload();

        const logbook = region(page, "Logboek");

        await expect(
            logbook.getByRole("heading", {
                level: 3,
                name: followedTitle,
            }),
        ).toBeVisible();
        await expect(
            logbook.getByRole("link", { name: followedTitle, exact: true }),
        ).toHaveAttribute("href", `/dashboard/lessen/${followedId}`);
        await expect(
            logbook.getByText("Afgerond", { exact: true }),
        ).toBeVisible();
        await expect(logbook).not.toContainText(absentTitle);
        await expect(logbook).not.toContainText(cancelledLessonTitle);
        await expect(logbook).not.toContainText(cancelledEnrollmentTitle);

        const pageTitles = Array.from(
            { length: 6 },
            (_, index) =>
                `E2E logboek rij ${String(index + 1).padStart(2, "0")} ${token}`,
        );

        await inBatches(
            pageTitles.map((_, index) => index),
            5,
            async (index) => {
                const title = pageTitles[index];

                if (!title) return;
                const lessonId = await makeLesson(
                    relativeDay(-(index + 1), 18, 0),
                    { title, spots: 10 },
                );

                await enroll(member.id, lessonId, "assigned");
            },
        );

        await page.reload();

        const firstPage = region(page, "Logboek");
        const firstPageRows = firstPage.getByRole("listitem");

        await expect(firstPageRows).toHaveCount(5);
        await expect(firstPageRows.first()).toContainText(pageTitles[0] ?? "");
        await expect(firstPageRows.last()).toContainText(pageTitles[4] ?? "");
        await expect(
            firstPage.getByRole("heading", {
                level: 3,
                name: followedTitle,
            }),
        ).toHaveCount(0);

        const older = firstPage.getByRole("link", {
            name: "Toon oudere lessen",
            exact: true,
        });

        await expect(older).toBeVisible();
        await expect(older).toHaveAttribute(
            "href",
            /\/dashboard\/voortgang\?logboek=2$/,
        );
        await older.click();
        await expect(page).toHaveURL(/\/dashboard\/voortgang\?logboek=2$/);

        const secondPage = region(page, "Logboek");

        await expect(secondPage.getByRole("listitem")).toHaveCount(7);
        await expect(
            secondPage.getByRole("heading", {
                level: 3,
                name: followedTitle,
            }),
        ).toBeVisible();
        await expect(
            secondPage.getByRole("link", { name: followedTitle, exact: true }),
        ).toHaveAttribute("href", `/dashboard/lessen/${followedId}`);
    });

    test("at 360px the progress page, the form and Meer waarden don't overflow", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const member = await createFreshUser();
        const api = await openMember(playwright, baseURL, member.email);

        await postMeasurement(api, {
            measuredAt: relativeDay(-3, 10, 0).toISOString(),
            weight: 70.2,
            bodyFatPercentage: 21.1,
            muscleMass: 50.1,
        });
        await postMeasurement(api, {
            measuredAt: relativeDay(-1, 10, 0).toISOString(),
            weight: 68.4,
            bodyFatPercentage: 20.9,
            muscleMass: 50.3,
        });
        await loginViaApi(page.request, member.email);
        await page.setViewportSize({ width: 360, height: 780 });
        await page.goto("/dashboard/voortgang");

        const main = page.locator("main");

        await expect(
            main.getByRole("heading", { level: 1, name: "Voortgang" }),
        ).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await main
            .getByRole("button", { name: "Meting toevoegen", exact: true })
            .click();
        await expect(
            main.getByRole("heading", { name: "Nieuwe meting" }),
        ).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await main
            .getByText("Meer waarden van je weegschaal", { exact: true })
            .click();
        await expect(
            main.locator("details").filter({
                hasText: "Meer waarden van je weegschaal",
            }),
        ).toHaveJSProperty("open", true);
        await expectNoHorizontalOverflow(page);
    });
});

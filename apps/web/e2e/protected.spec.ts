import { expect, test } from "@playwright/test";

import {
    USERS,
    authCookie,
    overviewHeading,
    loginViaApi,
    loginViaForm,
} from "./fixtures";

const SECTIONS = [
    { name: "Overzicht", path: "/dashboard" },
    { name: "Lessen", path: "/dashboard/lessen" },
    { name: "Events", path: "/dashboard/events" },
    { name: "Voortgang", path: "/dashboard/voortgang" },
    { name: "Ik", path: "/dashboard/ik" },
];

test.describe("Protected member zone", () => {
    for (const { path } of SECTIONS) {
        test(`${path} sends signed-out visitors to /login`, async ({
            page,
        }) => {
            await page.goto(path);
            await expect(page).toHaveURL(/\/login$/);
        });
    }

    test("an invalid auth cookie counts as signed out", async ({
        page,
        context,
        baseURL,
    }) => {
        await context.addCookies([
            { name: "payload-token", value: "niet-geldig", url: baseURL! },
        ]);

        await page.goto("/dashboard");
        await expect(page).toHaveURL(/\/login$/);
    });

    test("moving between pages after the session ended goes to /login", async ({
        page,
        context,
    }) => {
        await loginViaForm(page, USERS.member.email);
        await expect(page).toHaveURL(/\/dashboard$/);
        await context.clearCookies();

        // Client-side navigation: the layout isn't rendered again.
        await page.getByRole("link", { name: "Lessen" }).first().click();
        await expect(page).toHaveURL(/\/login$/);
    });

    test("the header nav reaches every section and marks the current one", async ({
        page,
    }) => {
        await loginViaApi(page.request, USERS.member.email);
        await page.goto("/dashboard");

        const nav = page.getByRole("navigation", { name: "Ledenomgeving" });
        await expect(nav.getByRole("link")).toHaveCount(SECTIONS.length);

        for (const { name, path } of SECTIONS) {
            await nav.getByRole("link", { name, exact: true }).click();
            await expect(page).toHaveURL(new RegExp(`${path}$`));
            await expect(
                nav.getByRole("link", { name, exact: true }),
            ).toHaveAttribute("aria-current", "page");
            await expect(
                page.locator('[aria-current="page"]:visible'),
            ).toHaveCount(1);
        }
    });

    test("'Les boeken' goes to Lessen", async ({ page }) => {
        await loginViaApi(page.request, USERS.member.email);
        await page.goto("/dashboard");

        await page.getByRole("link", { name: "Les boeken" }).click();
        await expect(page).toHaveURL(/\/dashboard\/lessen#rooster$/);
    });

    test("an unknown page or lesson shows the member zone's own 404, with a way back", async ({
        page,
    }) => {
        await loginViaApi(page.request, USERS.member.email);

        for (const path of [
            "/dashboard/bestaat-niet",
            "/dashboard/ik/bestaat/ook-niet",
            "/dashboard/lessen/999999999",
            "/dashboard/events/999999999",
            "/dashboard/events/programma/niet-geldig",
        ]) {
            const response = await page.goto(path);

            expect(response?.status(), `GET ${path}`).toBe(404);
            await expect(page).toHaveTitle("Pagina niet gevonden · Sportlab");
            await expect(
                page.getByRole("heading", {
                    level: 1,
                    name: "Deze pagina bestaat niet.",
                }),
            ).toBeVisible();
            await expect(
                page.getByRole("navigation", { name: "Ledenomgeving" }),
            ).toBeVisible();
        }

        await page
            .getByRole("main")
            .getByRole("link", { name: "Naar Overzicht" })
            .click();
        await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("an unknown page sends signed-out visitors to /login", async ({
        page,
    }) => {
        await page.goto("/dashboard/bestaat-niet");
        await expect(page).toHaveURL(/\/login$/);
    });

    test("Ik shows the account", async ({ page }) => {
        await loginViaApi(page.request, USERS.member.email);
        await page.goto("/dashboard/ik");

        await expect(page.getByText(USERS.member.email)).toBeVisible();
        await expect(page.getByText("Eva E2E")).toBeVisible();
    });
});

test.describe("Logout", () => {
    test("Uitloggen ends the session", async ({ page, context }) => {
        await loginViaApi(page.request, USERS.member.email);
        await page.goto("/dashboard/ik");

        await page.getByRole("button", { name: "Uitloggen" }).click();

        await expect(page).toHaveURL(/\/login$/);
        expect(await authCookie(context)).toBeUndefined();

        await page.goto("/dashboard");
        await expect(page).toHaveURL(/\/login$/);
    });

    test("the old token stops working after logout (session revoked)", async ({
        page,
        context,
        browser,
        baseURL,
    }) => {
        await loginViaApi(page.request, USERS.member.email);
        const token = (await authCookie(context))!.value;

        await page.goto("/dashboard/ik");
        await page.getByRole("button", { name: "Uitloggen" }).click();
        await expect(page).toHaveURL(/\/login$/);

        // Someone who copied the cookie before logout can't use it.
        const other = await browser.newContext();
        await other.addCookies([
            { name: "payload-token", value: token, url: baseURL! },
        ]);
        const otherPage = await other.newPage();
        await otherPage.goto("/dashboard");
        await expect(otherPage).toHaveURL(/\/login$/);
        await other.close();
    });
});

test.describe("Member zone on a phone (360px)", () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test("the five sections move to the bottom bar", async ({ page }) => {
        await loginViaApi(page.request, USERS.member.email);
        await page.goto("/dashboard");

        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            overviewHeading(USERS.member.firstName),
        );
        await expect(
            page.getByRole("link", { name: "Les boeken" }),
        ).toBeHidden();

        // Only the bottom bar is visible, so there is exactly one nav.
        const nav = page.getByRole("navigation", { name: "Ledenomgeving" });
        await expect(nav).toHaveCount(1);

        const box = await nav.boundingBox();
        const viewport = page.viewportSize()!;
        expect(box!.y + box!.height).toBeGreaterThan(viewport.height - 2);

        await nav.getByRole("link", { name: "Voortgang" }).click();
        await expect(page).toHaveURL(/\/dashboard\/voortgang$/);
    });
});

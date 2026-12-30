import { expect, test } from "@playwright/test";

import {
    CREDENTIALS_ERROR,
    E2E_PASSWORD,
    USERS,
    overviewHeading,
    loginViaApi,
    loginViaForm,
} from "./fixtures";

test.describe("Login", () => {
    test("shows the login screen with the campaign line and form", async ({
        page,
    }) => {
        await page.goto("/login");

        await expect(page).toHaveTitle(/Inloggen/);
        await expect(
            page.getByRole("heading", { level: 1, name: "Welkom terug." }),
        ).toBeVisible();
        await expect(page.getByText("To keep going.")).toBeVisible();
        await expect(page.getByLabel("Ingelogd blijven")).toBeChecked();
        await expect(
            page.getByRole("link", { name: "Wachtwoord vergeten?" }),
        ).toHaveAttribute("href", "/forgot-password");
        await expect(
            page.getByRole("link", { name: "Plan je gratis proefles →" }),
        ).toHaveAttribute("href", "/contact");
        await expect(
            page.getByRole("link", { name: "Activeer je account" }),
        ).toHaveAttribute("href", "/register");
    });

    test("logs a member in and shows the Overzicht greeting", async ({
        page,
    }) => {
        await loginViaForm(page, USERS.member.email);

        await expect(page).toHaveURL(/\/dashboard$/);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            overviewHeading(USERS.member.firstName),
        );
    });

    test("accepts the email address with surrounding spaces", async ({
        page,
    }) => {
        await loginViaForm(page, `  ${USERS.member.email}  `);

        await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("logs staff in too (coach and admin)", async ({ browser }) => {
        for (const user of [USERS.coach, USERS.admin]) {
            const context = await browser.newContext();
            const page = await context.newPage();

            await loginViaForm(page, user.email);

            await expect(page).toHaveURL(/\/dashboard$/);
            await expect(page.getByRole("heading", { level: 1 })).toHaveText(
                overviewHeading(user.firstName),
            );
            await context.close();
        }
    });

    test("a wrong password shows the Dutch error and keeps what was typed", async ({
        page,
    }) => {
        await loginViaForm(page, USERS.member.email, "niet-het-wachtwoord");

        await expect(page.getByText(CREDENTIALS_ERROR)).toBeVisible();
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByLabel("E-mailadres")).toHaveValue(
            USERS.member.email,
        );
        await expect(
            page.getByLabel("Wachtwoord", { exact: true }),
        ).toHaveValue("niet-het-wachtwoord");
        await expect(
            page.getByLabel("Wachtwoord", { exact: true }),
        ).toHaveAttribute("aria-invalid", "true");
    });

    test("an unknown email address gets the same error", async ({ page }) => {
        await loginViaForm(page, "bestaat-niet@sportlab.test", E2E_PASSWORD);

        await expect(page.getByText(CREDENTIALS_ERROR)).toBeVisible();
    });

    test("the error clears after a successful retry", async ({ page }) => {
        await loginViaForm(page, USERS.member.email, "fout");
        await expect(page.getByText(CREDENTIALS_ERROR)).toBeVisible();

        await page.getByLabel("Wachtwoord", { exact: true }).fill(E2E_PASSWORD);
        await page.getByRole("button", { name: "Inloggen" }).click();

        await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("the eye button shows and hides the password", async ({ page }) => {
        await page.goto("/login");
        const password = page.getByLabel("Wachtwoord", { exact: true });
        await password.fill("geheim123");

        await expect(password).toHaveAttribute("type", "password");
        await page.getByRole("button", { name: "Wachtwoord tonen" }).click();
        await expect(password).toHaveAttribute("type", "text");
        await page
            .getByRole("button", { name: "Wachtwoord verbergen" })
            .click();
        await expect(password).toHaveAttribute("type", "password");
    });

    test("pressing Enter submits the form", async ({ page }) => {
        await page.goto("/login");
        await page.getByLabel("E-mailadres").fill(USERS.member.email);
        await page.getByLabel("Wachtwoord", { exact: true }).fill(E2E_PASSWORD);
        await page.getByLabel("Wachtwoord", { exact: true }).press("Enter");

        await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("signed-in members skip the login and activation pages", async ({
        page,
    }) => {
        await loginViaApi(page.request, USERS.member.email);

        await page.goto("/login");
        await expect(page).toHaveURL(/\/dashboard$/);

        await page.goto("/register");
        await expect(page).toHaveURL(/\/dashboard$/);
    });
});

test.describe("Login on a phone (360px)", () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test("hides 'Ingelogd blijven' and moves 'Wachtwoord vergeten?' under the button", async ({
        page,
    }) => {
        await page.goto("/login");

        await expect(page.getByLabel("Ingelogd blijven")).toBeHidden();
        await expect(page.getByText("Ledenomgeving")).toBeHidden();

        const forgot = page.getByRole("link", { name: "Wachtwoord vergeten?" });
        await expect(forgot).toHaveCount(1);

        const button = await page
            .getByRole("button", { name: "Inloggen" })
            .boundingBox();
        const link = await forgot.boundingBox();
        expect(link!.y).toBeGreaterThan(button!.y);
    });

    test("still logs in (remembered by default)", async ({ page }) => {
        await loginViaForm(page, USERS.member.email);

        await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("has no horizontal overflow", async ({ page }) => {
        await page.goto("/login");

        const overflow = await page.evaluate(
            () =>
                document.documentElement.scrollWidth >
                document.documentElement.clientWidth,
        );
        expect(overflow).toBe(false);
    });
});

import { expect, test, type Page } from "@playwright/test";

import {
    E2E_PASSWORD,
    USERS,
    englishOverviewHeading,
    overviewHeading,
    loginViaForm,
} from "./fixtures";

const switchTo = (page: Page, language: "Nederlands" | "English") =>
    page.getByRole("button", { name: language, exact: true }).click();

const heading = (page: Page) => page.getByRole("heading", { level: 1 });

test.describe("Language", () => {
    test.describe("with an English browser", () => {
        test.use({ locale: "en-GB" });

        test("still starts in Dutch", async ({ page }) => {
            await page.goto("/login");

            await expect(heading(page)).toHaveText("Welkom terug.");
            await expect(page.locator("html")).toHaveAttribute("lang", "nl-NL");
        });
    });

    test("switches signed-out screens and remembers it on this device", async ({
        page,
    }) => {
        await page.goto("/login");
        await page.getByLabel("E-mailadres").fill("eva@example.com");
        await switchTo(page, "English");

        await expect(heading(page)).toHaveText("Welcome back.");
        await expect(page).toHaveTitle("Log in · Sportlab");
        await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
        // What was typed stays.
        await expect(page.getByLabel("Email address")).toHaveValue(
            "eva@example.com",
        );
        await expect(
            page.getByRole("button", { name: "English", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");

        await page.goto("/forgot-password");
        await expect(heading(page)).toHaveText("Forgot your password?");
        await page.getByLabel("Email address").fill("nope");
        await page.getByRole("button", { name: "Send me a link" }).click();
        await expect(
            page.getByText("Enter a valid email address."),
        ).toBeVisible();
    });

    test("fits next to the wordmark on a 360px phone", async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 740 });
        await page.goto("/login");

        const wordmark = await page
            .getByRole("link", { name: "Sportlab", exact: true })
            .boundingBox();
        const group = await page
            .getByRole("group", { name: "Taal" })
            .boundingBox();

        expect(group!.x).toBeGreaterThan(wordmark!.x + wordmark!.width);
        expect(group!.x + group!.width).toBeLessThanOrEqual(360);
    });

    // A coach: staff get Payload's language in the CMS, but the member zone uses their own.
    for (const role of ["member", "coach"] as const) {
        test(`saves the choice on the account of a ${role}`, async ({
            page,
            context,
        }) => {
            const user = USERS[role];
            await loginViaForm(page, user.email);
            await expect(heading(page)).toHaveText(
                overviewHeading(user.firstName),
            );
            await page.goto("/dashboard/ik");

            try {
                await switchTo(page, "English");
                await expect(heading(page)).toHaveText("Me");
                await expect(
                    page.getByRole("link", { name: "Progress" }).first(),
                ).toBeVisible();

                // From the account, not from this device.
                await context.clearCookies({ name: "sportlab-language" });
                await page.goto("/dashboard");
                await expect(heading(page)).toHaveText(
                    englishOverviewHeading(user.firstName),
                );
                await expect(
                    page.getByText(/^[A-Z][a-z]+ \d{1,2} [A-Z][a-z]+$/),
                ).toBeVisible();
            } finally {
                await page.goto("/dashboard/ik");
                await switchTo(page, "Nederlands");
                await expect(heading(page)).toHaveText("Ik");
            }
        });
    }

    test("signing in keeps the language chosen on the login screen, else the account's", async ({
        page,
        context,
    }) => {
        const { email, firstName } = USERS.member;
        const login = async (labels: {
            email: string;
            password: string;
            submit: string;
        }) => {
            await page.getByLabel(labels.email).fill(email);
            await page
                .getByLabel(labels.password, { exact: true })
                .fill(E2E_PASSWORD);
            await page.getByRole("button", { name: labels.submit }).click();
            await expect(page).toHaveURL(/\/dashboard$/);
        };

        try {
            // The account is Dutch; English is chosen here.
            await page.goto("/login");
            await switchTo(page, "English");
            await expect(heading(page)).toHaveText("Welcome back.");
            await login({
                email: "Email address",
                password: "Password",
                submit: "Log in",
            });
            await expect(heading(page)).toHaveText(
                englishOverviewHeading(firstName),
            );

            // Another device, nothing chosen: a Dutch login screen, then the account's English.
            await context.clearCookies();
            await page.goto("/login");
            await expect(heading(page)).toHaveText("Welkom terug.");
            await login({
                email: "E-mailadres",
                password: "Wachtwoord",
                submit: "Inloggen",
            });
            await expect(heading(page)).toHaveText(
                englishOverviewHeading(firstName),
            );
        } finally {
            await page.goto("/dashboard/ik");
            await switchTo(page, "Nederlands");
            await expect(heading(page)).toHaveText("Ik");
        }
    });
});

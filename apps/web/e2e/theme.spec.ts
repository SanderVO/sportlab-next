import { expect, test } from "@playwright/test";

import { USERS, loginViaForm } from "./fixtures";

const INK = "rgb(20, 17, 13)";
const SAND = "rgb(232, 224, 206)";
const WHITE = "rgb(255, 255, 255)";
const PAGE_LIGHT = "rgb(220, 217, 209)";

test.describe("Theme", () => {
    test("follows the device's setting, also when it changes", async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: "light" });
        await page.goto("/login");
        const heading = page.getByRole("heading", { level: 1 });

        await expect(page.locator("body")).toHaveCSS(
            "background-color",
            PAGE_LIGHT,
        );
        await expect(heading).toHaveCSS("color", INK);

        await page.emulateMedia({ colorScheme: "dark" });
        await expect(page.locator("body")).toHaveCSS("background-color", INK);
        await expect(heading).toHaveCSS("color", WHITE);
        await expect(page.getByLabel("E-mailadres")).toHaveCSS("color", WHITE);
    });

    test("turns the solid button sand in the dark member zone", async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: "dark" });
        await loginViaForm(page, USERS.member.email);
        await expect(page).toHaveURL(/\/dashboard$/);
        await page.goto("/dashboard/lessen");

        const book = page.getByRole("link", { name: "Les boeken" });
        await expect(book).toHaveCSS("background-color", SAND);
        await expect(book).toHaveCSS("color", INK);
    });

    test("keeps the sand notice readable in dark", async ({ page }) => {
        await page.emulateMedia({ colorScheme: "dark" });
        await page.goto("/forgot-password");
        await page.route("**/api/users/forgot-password", (route) =>
            route.fulfill({ json: { message: "Success" } }),
        );
        await page.getByLabel("E-mailadres").fill("e2e-member@sportlab.test");
        await page.getByRole("button", { name: "Stuur me een link" }).click();

        const notice = page.getByRole("status");
        await expect(notice).toHaveCSS("background-color", SAND);
        await expect(notice).toHaveCSS("color", INK);
    });
});

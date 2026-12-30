import { expect, test, type Page } from "@playwright/test";

import {
    CREDENTIALS_ERROR,
    E2E_PASSWORD,
    USERS,
    englishOverviewHeading,
    loginViaForm,
    readState,
} from "./fixtures";
import { emailsTo, linkIn, requireMailpit, waitForEmail } from "./mailpit";

/** The confirmation must take focus when it replaces the form (keyboard users). */
async function expectFocusOnStatus(page: Page) {
    await expect(page.getByRole("status")).toBeVisible();
    expect(
        await page.evaluate(() => {
            const status = document.querySelector('[role="status"]');
            return !!status && !!document.activeElement?.contains(status);
        }),
    ).toBe(true);
}

test.describe("Wachtwoord vergeten", () => {
    test("sends the link and confirms without saying whether the address exists", async ({
        page,
    }) => {
        for (const email of [USERS.member.email, "onbekend@sportlab.test"]) {
            await page.goto("/forgot-password");
            await expect(
                page.getByRole("heading", {
                    level: 1,
                    name: "Wachtwoord vergeten?",
                }),
            ).toBeVisible();

            await page.getByLabel("E-mailadres").fill(email);
            await page
                .getByRole("button", { name: "Stuur me een link" })
                .click();

            await expect(page.getByRole("status")).toHaveText(
                /Als dit e-mailadres bij ons bekend is/,
            );
            await expectFocusOnStatus(page);
        }
    });

    test("emails a link to known addresses only", async ({ page }) => {
        await requireMailpit();
        const since = new Date();
        const unknown = `onbekend-${Date.now()}@sportlab.test`;

        // The unknown address first: once the coach's email is in, the other would be too. Not the
        // member: Payload ignores a second request for an account shortly after the first.
        for (const email of [unknown, USERS.coach.email]) {
            await page.goto("/forgot-password");
            await page.getByLabel("E-mailadres").fill(email);
            await page
                .getByRole("button", { name: "Stuur me een link" })
                .click();
            await expect(page.getByRole("status")).toBeVisible();
        }

        const email = await waitForEmail(USERS.coach.email, { since });
        expect(email.Text).toContain(linkIn(email, "/reset-password?token="));
        expect(email.Text).toContain(`Hoi ${USERS.coach.firstName}, `);
        expect(await emailsTo(unknown, since)).toHaveLength(0);
    });

    test("checks the email address before sending", async ({ page }) => {
        await page.goto("/forgot-password");
        await page.getByLabel("E-mailadres").fill("geen-adres");
        await page.getByRole("button", { name: "Stuur me een link" }).click();

        await expect(
            page.getByText("Vul een geldig e-mailadres in."),
        ).toBeVisible();
        await expect(page.getByRole("status")).toHaveCount(0);
    });

    test("is reachable from the login and leads back to it", async ({
        page,
    }) => {
        await page.goto("/login");
        await page.getByRole("link", { name: "Wachtwoord vergeten?" }).click();
        await expect(page).toHaveURL(/\/forgot-password$/);

        await page.getByRole("link", { name: "Terug naar inloggen" }).click();
        await expect(page).toHaveURL(/\/login$/);
    });
});

test.describe("Account activeren (/register)", () => {
    test("sends the set-password link to members", async ({ page }) => {
        await page.goto("/login");
        await page.getByRole("link", { name: "Activeer je account" }).click();
        await expect(page).toHaveURL(/\/register$/);
        await expect(
            page.getByRole("heading", { level: 1, name: "Account activeren." }),
        ).toBeVisible();

        await page.getByLabel("E-mailadres").fill(USERS.member.email);
        await page
            .getByRole("button", { name: "Activeer mijn account" })
            .click();

        await expect(page.getByRole("status")).toHaveText(
            /Als je lid bent met dit e-mailadres/,
        );
        await expectFocusOnStatus(page);
    });

    test("doesn't create accounts for unknown addresses", async ({
        page,
        request,
    }) => {
        const email = `nieuw-${Date.now()}@sportlab.test`;

        await page.goto("/register");
        await page.getByLabel("E-mailadres").fill(email);
        await page
            .getByRole("button", { name: "Activeer mijn account" })
            .click();
        await expect(page.getByRole("status")).toBeVisible();

        const res = await request.post("/api/users/login", {
            data: { email, password: E2E_PASSWORD },
        });
        expect(res.status()).toBe(401);
    });
});

test.describe("Nieuw wachtwoord (/reset-password)", () => {
    test("without a token: explains and offers a new link", async ({
        page,
    }) => {
        await page.goto("/reset-password");

        await expect(
            page.getByRole("heading", {
                level: 1,
                name: "Deze link werkt niet.",
            }),
        ).toBeVisible();
        await page.getByRole("link", { name: "Nieuwe link aanvragen" }).click();
        await expect(page).toHaveURL(/\/forgot-password$/);
    });

    test("an invalid token says the link expired", async ({ page }) => {
        await page.goto("/reset-password?token=verlopen-token");

        await page
            .getByLabel("Nieuw wachtwoord", { exact: true })
            .fill("NieuwWachtwoord1!");
        await page
            .getByLabel("Herhaal wachtwoord", { exact: true })
            .fill("NieuwWachtwoord1!");
        await page.getByRole("button", { name: "Wachtwoord opslaan" }).click();

        await expect(
            page.getByText("Deze link is verlopen of al gebruikt."),
        ).toBeVisible();
        await expect(
            page.getByRole("link", { name: "Vraag een nieuwe aan" }),
        ).toHaveAttribute("href", "/forgot-password");
    });

    // These change the e2e-reset user's password: run in order.
    test.describe.serial("with a valid token", () => {
        const NEW_PASSWORD = "Nieuw-e2e-wachtwoord-1";

        test("validates, saves, and signs the member in", async ({ page }) => {
            const { resetToken } = readState();
            await page.goto(`/reset-password?token=${resetToken}`);

            const password = page.getByLabel("Nieuw wachtwoord", {
                exact: true,
            });
            const repeat = page.getByLabel("Herhaal wachtwoord", {
                exact: true,
            });
            const save = page.getByRole("button", {
                name: "Wachtwoord opslaan",
            });

            await password.fill("kort");
            await repeat.fill("kort");
            await save.click();
            await expect(
                page.getByText("Kies een wachtwoord van minimaal 8 tekens."),
            ).toBeVisible();

            await password.fill(NEW_PASSWORD);
            await repeat.fill(`${NEW_PASSWORD}x`);
            await save.click();
            await expect(
                page.getByText("De wachtwoorden zijn niet hetzelfde."),
            ).toBeVisible();

            // The language chosen here goes along to the account, like at login.
            await page
                .getByRole("button", { name: "English", exact: true })
                .click();
            await page
                .getByLabel("Repeat password", { exact: true })
                .fill(NEW_PASSWORD);
            await page.getByRole("button", { name: "Save password" }).click();

            await expect(page).toHaveURL(/\/dashboard$/);
            await expect(page.getByRole("heading", { level: 1 })).toHaveText(
                englishOverviewHeading(USERS.reset.firstName),
            );
        });

        test("the new password works and the old one doesn't", async ({
            page,
        }) => {
            await loginViaForm(page, USERS.reset.email, E2E_PASSWORD);
            await expect(page.getByText(CREDENTIALS_ERROR)).toBeVisible();

            await loginViaForm(page, USERS.reset.email, NEW_PASSWORD);
            await expect(page).toHaveURL(/\/dashboard$/);
        });

        test("the token can't be used twice", async ({ page }) => {
            const { resetToken } = readState();
            await page.goto(`/reset-password?token=${resetToken}`);

            await page
                .getByLabel("Nieuw wachtwoord", { exact: true })
                .fill("Nog-een-wachtwoord-2");
            await page
                .getByLabel("Herhaal wachtwoord", { exact: true })
                .fill("Nog-een-wachtwoord-2");
            await page
                .getByRole("button", { name: "Wachtwoord opslaan" })
                .click();

            await expect(
                page.getByText("Deze link is verlopen of al gebruikt."),
            ).toBeVisible();
        });

        test("the link from the email sets a new password", async ({
            page,
        }) => {
            await requireMailpit();
            const since = new Date();

            await page.goto("/forgot-password");
            await page.getByLabel("E-mailadres").fill(USERS.reset.email);
            await page
                .getByRole("button", { name: "Stuur me een link" })
                .click();

            const email = await waitForEmail(USERS.reset.email, { since });
            await page.goto(linkIn(email, "/reset-password?token="));

            for (const label of ["Nieuw wachtwoord", "Herhaal wachtwoord"]) {
                await page
                    .getByLabel(label, { exact: true })
                    .fill("Via-de-mail-3");
            }

            await page
                .getByRole("button", { name: "Wachtwoord opslaan" })
                .click();
            await expect(page).toHaveURL(/\/dashboard$/);
        });
    });
});

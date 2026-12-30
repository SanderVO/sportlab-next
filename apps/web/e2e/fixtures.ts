import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
    expect,
    type APIRequestContext,
    type BrowserContext,
    type Page,
} from "@playwright/test";

/** Password of every seeded e2e user (scripts/e2e-seed.ts). Local test accounts only. */
export const E2E_PASSWORD = process.env.E2E_PASSWORD ?? "Sportlab-e2e-2026!";

export const STATE_FILE = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    ".state.json",
);

/** Keep in sync with scripts/e2e-seed.ts. */
export const USERS = {
    member: { email: "e2e-member@sportlab.test", firstName: "Eva" },
    coach: { email: "e2e-coach@sportlab.test", firstName: "Cas" },
    admin: { email: "e2e-admin@sportlab.test", firstName: "Ada" },
    /** Only the reset-password tests use (and change) this one. */
    reset: { email: "e2e-reset@sportlab.test", firstName: "Rik" },
} as const;

export const AUTH_COOKIE = "payload-token";

export const HOUR = 60 * 60;
export const DAY = 24 * HOUR;

export const CREDENTIALS_ERROR =
    "Dit e-mailadres en wachtwoord horen niet bij elkaar.";

export const readState = (): {
    resetToken: string;
    /** Logins from 13 hours ago. */
    oldTokens: { coach: string; member: string };
    eventCancel: {
        eventId: number;
        registrationId: number;
        token: string;
    };
    /** A draft whose scheduled publish is due. */
    scheduledEventSlug: string;
} => JSON.parse(readFileSync(STATE_FILE, "utf8"));

/** Fills in and submits the member-zone login form. */
export async function loginViaForm(
    page: Page,
    email: string,
    password = E2E_PASSWORD,
    { remember }: { remember?: boolean } = {},
) {
    await page.goto("/login");
    await page.getByLabel("E-mailadres").fill(email);
    await page.getByLabel("Wachtwoord", { exact: true }).fill(password);

    if (remember !== undefined) {
        await page.getByLabel("Ingelogd blijven").setChecked(remember);
    }

    await page.getByRole("button", { name: "Inloggen" }).click();
}

/** Logs in through Payload's REST API: fast setup for tests that aren't about the login form. */
export async function loginViaApi(request: APIRequestContext, email: string) {
    const res = await request.post("/api/users/login", {
        data: { email, password: E2E_PASSWORD },
    });
    expect(res.ok(), `API login for ${email}`).toBeTruthy();
}

export async function authCookie(context: BrowserContext) {
    return (await context.cookies()).find((c) => c.name === AUTH_COOKIE);
}

/** Seconds from now until the JWT in the auth cookie expires. */
export function tokenSecondsLeft(token: string) {
    const { exp } = JSON.parse(
        Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as { exp: number };
    return exp - Date.now() / 1000;
}

/** Seconds from now until the cookie expires; -1 for a session cookie. */
export const cookieSecondsLeft = (expires: number) =>
    expires === -1 ? -1 : expires - Date.now() / 1000;

/** The Overzicht greeting: "Goedemorgen, Eva." / "Goedemiddag, Eva." / "Goedenavond, Eva." */
export const greeting = (firstName: string) =>
    new RegExp(`^Goede(morgen|middag|navond), ${firstName}\\.$`);

/** The Overzicht heading of anyone: the greeting, or the welcome for a member without any data. */
export const overviewHeading = (firstName: string) =>
    new RegExp(
        `^(Goede(morgen|middag|navond), ${firstName}|Welkom bij Sportlab, ${firstName})\\.$`,
    );

export const englishOverviewHeading = (firstName: string) =>
    new RegExp(
        `^(Good (morning|afternoon|evening), ${firstName}|Welcome to Sportlab, ${firstName})\\.$`,
    );

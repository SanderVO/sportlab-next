import { expect, test } from "@playwright/test";

import {
    AUTH_COOKIE,
    DAY,
    E2E_PASSWORD,
    HOUR,
    USERS,
    authCookie,
    cookieSecondsLeft,
    loginViaApi,
    loginViaForm,
    readState,
    tokenSecondsLeft,
} from "./fixtures";

/** Allowed drift between the server's clock/expiry and the check, in seconds. */
const SLACK = 10 * 60;

const expectAbout = (actual: number, expected: number) => {
    expect(actual).toBeGreaterThan(expected - SLACK);
    expect(actual).toBeLessThan(expected + SLACK);
};

test.describe("Session lifetime ('Ingelogd blijven')", () => {
    test("member, remembered: 30-day cookie and token", async ({
        page,
        context,
    }) => {
        await loginViaForm(page, USERS.member.email, undefined, {
            remember: true,
        });
        await expect(page).toHaveURL(/\/dashboard$/);

        const cookie = await authCookie(context);
        expect(cookie).toBeDefined();
        expect(cookie!.httpOnly).toBe(true);
        expectAbout(cookieSecondsLeft(cookie!.expires), 30 * DAY);
        expectAbout(tokenSecondsLeft(cookie!.value), 30 * DAY);
    });

    test("member, not remembered: session cookie", async ({
        page,
        context,
    }) => {
        await loginViaForm(page, USERS.member.email, undefined, {
            remember: false,
        });
        await expect(page).toHaveURL(/\/dashboard$/);

        const cookie = await authCookie(context);
        expect(cookie).toBeDefined();
        expect(cookie!.expires).toBe(-1);
        expect(cookie!.httpOnly).toBe(true);
    });

    test("coach, remembered: only 12 hours", async ({ page, context }) => {
        await loginViaForm(page, USERS.coach.email, undefined, {
            remember: true,
        });
        await expect(page).toHaveURL(/\/dashboard$/);

        const cookie = await authCookie(context);
        expectAbout(cookieSecondsLeft(cookie!.expires), 12 * HOUR);
        expectAbout(tokenSecondsLeft(cookie!.value), 12 * HOUR);
    });

    test("the server ends an older staff login, whatever its token says", async ({
        request,
    }) => {
        const { oldTokens } = readState();
        const userOf = async (token: string) => {
            const res = await request.get("/api/users/me", {
                headers: { Authorization: `JWT ${token}` },
            });
            return ((await res.json()) as { user: unknown }).user;
        };

        expect(await userOf(oldTokens.coach)).toBeNull();
        expect(await userOf(oldTokens.member)).toBeTruthy();
    });

    test("admin, remembered: only 2 hours", async ({ page, context }) => {
        await loginViaForm(page, USERS.admin.email, undefined, {
            remember: true,
        });
        await expect(page).toHaveURL(/\/dashboard$/);

        const cookie = await authCookie(context);
        expectAbout(cookieSecondsLeft(cookie!.expires), 2 * HOUR);
        expectAbout(tokenSecondsLeft(cookie!.value), 2 * HOUR);
    });

    test("admin through Payload's own login: 2-hour token", async ({
        request,
    }) => {
        const res = await request.post("/api/users/login", {
            data: {
                email: USERS.admin.email,
                password: E2E_PASSWORD,
            },
        });
        expect(res.ok()).toBeTruthy();

        const { token, exp } = (await res.json()) as {
            token?: string;
            exp: number;
        };
        expectAbout(exp - Date.now() / 1000, 2 * HOUR);

        const cookieToken =
            token ??
            (await request.storageState()).cookies.find(
                (c) => c.name === AUTH_COOKIE,
            )?.value;
        expect(cookieToken).toBeTruthy();
        expectAbout(tokenSecondsLeft(cookieToken!), 2 * HOUR);
    });

    test("token refresh keeps each role's limit", async ({
        playwright,
        baseURL,
    }) => {
        for (const [user, expected] of [
            [USERS.admin, 2 * HOUR],
            [USERS.coach, 12 * HOUR],
            [USERS.member, 30 * DAY],
        ] as const) {
            // Payload only reads the auth cookie when the request carries an allowed Origin (csrf).
            const request = await playwright.request.newContext({
                baseURL,
                extraHTTPHeaders: { origin: baseURL! },
            });
            await loginViaApi(request, user.email);

            const res = await request.post("/api/users/refresh-token");
            expect(res.ok(), `refresh for ${user.email}`).toBeTruthy();

            const { exp, refreshedToken } = (await res.json()) as {
                exp: number;
                refreshedToken: string;
            };
            expectAbout(exp - Date.now() / 1000, expected);
            expectAbout(tokenSecondsLeft(refreshedToken), expected);
            await request.dispose();
        }
    });
});

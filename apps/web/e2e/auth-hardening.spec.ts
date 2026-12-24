import { randomInt, randomUUID } from "node:crypto";
import {
    expect,
    test,
    type APIRequestContext,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { E2E_SERVER } from "../playwright.config";
import {
    E2E_PASSWORD,
    USERS,
    authCookie,
    loginViaApi,
    loginViaForm,
} from "./fixtures";

/** Its own address per context, so these failed logins don't count for the other tests. */
const randomIp = () =>
    `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

type Playwright = PlaywrightWorkerArgs["playwright"];

const newRequest = (
    playwright: Playwright,
    baseURL: string | undefined,
    ip = randomIp(),
) =>
    playwright.request.newContext({
        baseURL,
        // Payload only reads the auth cookie when the request carries an allowed Origin (csrf).
        extraHTTPHeaders: { origin: baseURL ?? "", "cf-connecting-ip": ip },
    });

const login = (request: APIRequestContext, email: string, password: string) =>
    request.post("/api/users/login", { data: { email, password } });

/** A member that only exists during the test, created by the admin. */
async function withTemporaryMember(
    admin: APIRequestContext,
    run: (user: { id: number; email: string }) => Promise<void>,
) {
    const email = `e2e-tmp-${randomUUID()}@sportlab.test`;
    const res = await admin.post("/api/users", {
        data: {
            email,
            password: E2E_PASSWORD,
            firstName: "Tijdelijk",
            lastName: "E2E",
            roles: ["user"],
            status: "active",
            language: "nl",
        },
    });
    expect(res.status()).toBe(201);
    const { doc } = (await res.json()) as { doc: { id: number } };

    try {
        await run({ id: doc.id, email });
    } finally {
        // Opening the account in the CMS locks it for others.
        const deleted = await admin.delete(
            `/api/users/${doc.id}?overrideLock=true`,
        );
        expect(deleted.status()).toBe(200);
    }
}

test.describe("Auth hardening", () => {
    let admin: APIRequestContext;

    test.beforeEach(async ({ playwright, baseURL }) => {
        admin = await newRequest(playwright, baseURL);
        await loginViaApi(admin, USERS.admin.email);
    });

    test.afterEach(async () => {
        await admin.dispose();
    });

    test("only admins can unlock an account", async ({
        playwright,
        baseURL,
    }) => {
        const member = await newRequest(playwright, baseURL);
        await loginViaApi(member, USERS.member.email);
        const data = { email: USERS.coach.email };

        expect(
            (await member.post("/api/users/unlock", { data })).status(),
        ).toBe(403);
        expect((await admin.post("/api/users/unlock", { data })).status()).toBe(
            200,
        );
        await member.dispose();
    });

    test("deactivating an account ends its sessions and blocks login", async ({
        playwright,
        baseURL,
    }) => {
        await withTemporaryMember(admin, async ({ id, email }) => {
            const member = await newRequest(playwright, baseURL);
            await loginViaApi(member, email);
            const me = async () =>
                (
                    (await (await member.get("/api/users/me")).json()) as {
                        user: unknown;
                    }
                ).user;
            const setStatus = async (status: string) =>
                expect(
                    (
                        await admin.patch(`/api/users/${id}`, {
                            data: { status },
                        })
                    ).status(),
                ).toBe(200);

            expect(await me()).toBeTruthy();

            await setStatus("inactive");
            expect(await me()).toBeNull();
            expect((await login(member, email, E2E_PASSWORD)).status()).toBe(
                401,
            );

            // The old session doesn't come back; logging in works again.
            await setStatus("active");
            expect(await me()).toBeNull();
            expect((await login(member, email, E2E_PASSWORD)).status()).toBe(
                200,
            );
            await member.dispose();
        });
    });

    test("the server refuses passwords under 8 characters", async ({
        playwright,
        baseURL,
    }) => {
        await withTemporaryMember(admin, async ({ id, email }) => {
            const member = await newRequest(playwright, baseURL);
            await loginViaApi(member, email);
            const password = "kort123";

            expect(
                (
                    await member.patch(`/api/users/${id}`, {
                        data: { password },
                    })
                ).status(),
            ).toBe(400);

            const reset = await member.post("/api/users/reset-password", {
                data: { token: "maakt-niet-uit", password },
            });
            expect(reset.status()).toBe(400);
            expect(await reset.text()).toContain("minimaal 8 tekens");

            expect((await login(member, email, E2E_PASSWORD)).status()).toBe(
                200,
            );
            await member.dispose();
        });
    });

    test("members need their current password to change it", async ({
        playwright,
        baseURL,
    }) => {
        await withTemporaryMember(admin, async ({ id, email }) => {
            const password = "Nieuw-e2e-wachtwoord-3";
            const [member, otherDevice] = await Promise.all([
                newRequest(playwright, baseURL),
                newRequest(playwright, baseURL),
            ]);
            await loginViaApi(member, email);
            await loginViaApi(otherDevice, email);

            const change = (data: Record<string, string>) =>
                member.patch(`/api/users/${id}`, { data });
            const isLoggedIn = async (request: APIRequestContext) => {
                const res = await request.get("/api/users/me");
                return !!((await res.json()) as { user: unknown }).user;
            };

            const missing = await change({ password });
            expect(missing.status()).toBe(400);
            expect(await missing.text()).toContain(
                "Vul je huidige wachtwoord in.",
            );

            const wrong = await change({ password, currentPassword: "fout" });
            expect(wrong.status()).toBe(400);
            expect(await wrong.text()).toContain(
                "Dit is niet je huidige wachtwoord.",
            );

            // The bulk endpoint is no way around it.
            const bulk = await member.patch(
                `/api/users?where[id][equals]=${id}`,
                { data: { password } },
            );
            expect(bulk.status()).toBe(400);

            // Nothing changed, and other updates don't need it.
            expect(await isLoggedIn(otherDevice)).toBe(true);
            expect((await change({ language: "nl" })).status()).toBe(200);

            const changed = await change({
                password,
                currentPassword: E2E_PASSWORD,
            });
            expect(changed.status()).toBe(200);
            expect(await changed.text()).not.toContain(E2E_PASSWORD);

            expect(await isLoggedIn(member)).toBe(true);
            expect(await isLoggedIn(otherDevice)).toBe(false);
            expect(
                (await login(otherDevice, email, E2E_PASSWORD)).status(),
            ).toBe(401);
            expect((await login(otherDevice, email, password)).status()).toBe(
                200,
            );
            await member.dispose();
            await otherDevice.dispose();
        });
    });

    test("limits guesses of the current password per account", async ({
        playwright,
        baseURL,
    }) => {
        await withTemporaryMember(admin, async ({ id, email }) => {
            const member = await newRequest(playwright, baseURL);
            await loginViaApi(member, email);
            const change = (currentPassword: string) =>
                member
                    .patch(`/api/users/${id}`, {
                        data: {
                            password: "Nieuw-e2e-wachtwoord-3",
                            currentPassword,
                        },
                    })
                    .then((res) => res.status());

            const statuses = await Promise.all(
                Array.from({ length: 7 }, (_, i) => change(`fout-${i}`)),
            );
            expect(statuses.filter((status) => status === 400)).toHaveLength(5);
            expect(statuses.filter((status) => status === 429)).toHaveLength(2);

            // Also with the right one, until the limit has passed.
            expect(await change(E2E_PASSWORD)).toBe(429);
            await member.dispose();
        });
    });

    test("admins change passwords in the CMS without a current one", async ({
        page,
        playwright,
        baseURL,
    }) => {
        await withTemporaryMember(admin, async ({ id, email }) => {
            await loginViaForm(page, USERS.admin.email);
            await expect(page).toHaveURL(/\/dashboard$/);

            const setPassword = async (path: string, password: string) => {
                await page.goto(path);
                await page.locator("#change-password").click();
                await page.locator("#field-password").fill(password);
                await page.locator("#field-confirm-password").fill(password);

                // Payload ignores a save until its delayed field validation has caught up.
                await expect(async () => {
                    const saved = page.waitForResponse(
                        (res) =>
                            res.url().includes(`/api/users/${id}`) &&
                            res.request().method() === "PATCH",
                        { timeout: 3000 },
                    );
                    await page.locator("#action-save").click();
                    expect((await saved).status()).toBe(200);
                }).toPass();

                const visitor = await newRequest(playwright, baseURL);
                expect((await login(visitor, email, password)).status()).toBe(
                    200,
                );
                await visitor.dispose();
            };

            await setPassword(
                `/admin/collections/users/${id}`,
                "Nieuw-e2e-wachtwoord-3",
            );

            // Their own, as an admin.
            expect(
                (
                    await admin.patch(`/api/users/${id}`, {
                        data: { roles: ["admin"] },
                    })
                ).status(),
            ).toBe(200);
            await page.context().clearCookies();
            await loginViaForm(page, email, "Nieuw-e2e-wachtwoord-3");
            await expect(page).toHaveURL(/\/dashboard$/);
            await setPassword("/admin/account", "Nieuw-e2e-wachtwoord-4");
        });
    });

    test("the first-user endpoint is closed", async ({
        playwright,
        baseURL,
    }) => {
        const visitor = await newRequest(playwright, baseURL);
        const res = await visitor.post("/api/users/first-register", {
            data: {
                email: "eerste@sportlab.test",
                password: E2E_PASSWORD,
                roles: ["admin"],
            },
        });

        expect(res.status()).toBe(403);
        // In development Payload's own endpoint answers, which only works on an empty database.
        if (E2E_SERVER === "start") {
            expect(await res.text()).toContain("ALLOW_FIRST_USER_REGISTRATION");
        }
        await visitor.dispose();
    });

    test("MCP keys expire, admins can end them, and a new password does too", async ({
        playwright,
        baseURL,
    }) => {
        const KEYS = "/api/payload-mcp-api-keys";
        const inDays = (days: number) =>
            new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

        await withTemporaryMember(admin, async ({ id, email }) => {
            const patchUser = async (data: Record<string, unknown>) =>
                expect(
                    (await admin.patch(`/api/users/${id}`, { data })).status(),
                ).toBe(200);
            await patchUser({ roles: ["coach"] });

            const coach = await newRequest(playwright, baseURL);
            await loginViaApi(coach, email);
            const createKey = async (request: APIRequestContext) => {
                const secret = randomUUID();
                const res = await request.post(KEYS, {
                    data: { label: "e2e", apiKey: secret, enableAPIKey: true },
                });
                expect(res.status()).toBe(201);
                const { doc } = (await res.json()) as {
                    doc: { id: number; expiresAt: string };
                };
                return { ...doc, secret };
            };
            const useKey = (secret: string) =>
                coach
                    .post("/api/mcp", {
                        headers: {
                            Authorization: `Bearer ${secret}`,
                            accept: "application/json, text/event-stream",
                        },
                        data: {
                            jsonrpc: "2.0",
                            id: 1,
                            method: "initialize",
                            params: {
                                protocolVersion: "2025-03-26",
                                capabilities: {},
                                clientInfo: { name: "e2e", version: "1" },
                            },
                        },
                    })
                    .then((res) => res.status());

            // A year by default, and at most. Admins can end the key of someone else.
            const first = await createKey(coach);
            const daysLeft =
                (new Date(first.expiresAt).getTime() - Date.now()) / 864e5;
            expect(daysLeft).toBeGreaterThan(364);
            expect(daysLeft).toBeLessThan(367);
            expect(await useKey(first.secret)).toBe(200);

            const setExpiry = async (expiresAt: string) =>
                (
                    await admin.patch(`${KEYS}/${first.id}`, {
                        data: { expiresAt },
                    })
                ).status();
            expect(await setExpiry(inDays(400))).toBe(400);
            expect(await setExpiry(inDays(-1))).toBe(200);
            expect(await useKey(first.secret)).toBe(401);
            expect((await admin.delete(`${KEYS}/${first.id}`)).status()).toBe(
                200,
            );

            // Coaches still can't touch the keys of others.
            const adminKey = await createKey(admin);
            expect((await coach.get(`${KEYS}/${adminKey.id}`)).status()).toBe(
                404,
            );
            expect(
                (await coach.delete(`${KEYS}/${adminKey.id}`)).status(),
            ).toBe(403);

            // A new password ends the user's own keys only.
            const second = await createKey(coach);
            await patchUser({ firstName: "Anders" });
            expect(await useKey(second.secret)).toBe(200);
            await patchUser({ password: "Nieuw-e2e-wachtwoord-3" });
            expect(await useKey(second.secret)).toBe(401);
            expect(await useKey(adminKey.secret)).toBe(200);
            await admin.delete(`${KEYS}/${adminKey.id}`);

            // Keys don't come back with a reactivated account.
            expect(
                (await login(coach, email, "Nieuw-e2e-wachtwoord-3")).status(),
            ).toBe(200);
            const third = await createKey(coach);
            await patchUser({ status: "inactive" });
            await patchUser({ status: "active" });
            expect(await useKey(third.secret)).toBe(401);

            await admin.delete(`${KEYS}?where[user][equals]=${id}`);
            await coach.dispose();
        });
    });

    test("a locked account answers like an unknown one", async ({
        playwright,
        baseURL,
    }) => {
        await withTemporaryMember(admin, async ({ email }) => {
            const visitor = await newRequest(playwright, baseURL);

            for (let i = 0; i < 5; i++) {
                await login(visitor, email, "niet-het-wachtwoord");
            }

            // The right password, so only the lock can refuse it.
            const locked = await login(visitor, email, E2E_PASSWORD);
            const unknown = await login(
                visitor,
                "bestaat-niet@sportlab.test",
                E2E_PASSWORD,
            );

            expect(locked.status()).toBe(401);
            expect(unknown.status()).toBe(401);
            expect(await locked.text()).toBe(await unknown.text());
            await visitor.dispose();
        });
    });

    test("limits failed logins per IP address, also in the login form", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const ip = randomIp();
        const visitor = await newRequest(playwright, baseURL, ip);

        // Successful logins don't count.
        await loginViaApi(visitor, USERS.member.email);

        const statuses = await Promise.all(
            Array.from({ length: 22 }, (_, i) =>
                login(visitor, `onbekend-${i}@sportlab.test`, "fout").then(
                    (res) => res.status(),
                ),
            ),
        );
        expect(statuses.filter((status) => status === 401)).toHaveLength(20);
        expect(statuses.filter((status) => status === 429)).toHaveLength(2);

        await page.route("**/login", (route) =>
            route.continue({
                headers: {
                    ...route.request().headers(),
                    "cf-connecting-ip": ip,
                },
            }),
        );
        await loginViaForm(page, USERS.member.email);
        await expect(
            page.getByText("Te veel pogingen. Probeer het over een kwartier"),
        ).toBeVisible();

        const other = await newRequest(playwright, baseURL);
        await loginViaApi(other, USERS.member.email);
        await other.dispose();
        await visitor.dispose();
    });

    test("limits reset emails per IP address", async ({
        playwright,
        baseURL,
    }) => {
        const visitor = await newRequest(playwright, baseURL);
        const statuses = await Promise.all(
            Array.from({ length: 21 }, (_, i) =>
                visitor
                    .post("/api/users/forgot-password", {
                        data: { email: `onbekend-${i}@sportlab.test` },
                    })
                    .then((res) => res.status()),
            ),
        );

        expect(statuses.filter((status) => status === 200)).toHaveLength(20);
        expect(statuses.filter((status) => status === 429)).toHaveLength(1);
        await visitor.dispose();
    });

    // The database pool has 10 connections: a request may not wait for a second one.
    test("a burst of profile updates doesn't lock up the server", async ({
        playwright,
        baseURL,
    }) => {
        await withTemporaryMember(admin, async ({ id, email }) => {
            const member = await newRequest(playwright, baseURL);
            await loginViaApi(member, email);
            const statuses = await Promise.all(
                Array.from({ length: 20 }, () =>
                    member
                        .patch(`/api/users/${id}`, { data: { language: "nl" } })
                        .then((res) => res.status()),
                ),
            );

            expect(statuses).toEqual(Array(20).fill(200));
            await member.dispose();
        });
    });

    test("the auth cookie is Secure in production", async ({
        page,
        context,
    }) => {
        await loginViaForm(page, USERS.member.email);
        await expect(page).toHaveURL(/\/dashboard$/);

        expect((await authCookie(context))?.secure).toBe(
            E2E_SERVER === "start",
        );
    });
});

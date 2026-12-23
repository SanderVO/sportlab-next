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
        await admin.delete(`/api/users/${doc.id}`);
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

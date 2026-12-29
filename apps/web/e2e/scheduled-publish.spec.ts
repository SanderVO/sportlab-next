import { expect, test } from "@playwright/test";

import { USERS, loginViaApi, readState } from "./fixtures";

const RUN_JOBS = "/api/payload-jobs/run";

test.describe("Scheduled publishing", () => {
    test("only the cron secret or an admin may run the jobs", async ({
        playwright,
        baseURL,
    }) => {
        const extraHTTPHeaders = { origin: baseURL ?? "" };
        const visitor = await playwright.request.newContext({ baseURL });
        const member = await playwright.request.newContext({
            baseURL,
            extraHTTPHeaders,
        });
        await loginViaApi(member, USERS.member.email);

        expect((await visitor.get(RUN_JOBS)).status()).toBe(401);
        expect((await member.get(RUN_JOBS)).status()).toBe(401);
        const wrongSecret = await visitor.get(RUN_JOBS, {
            headers: { authorization: "Bearer wrong" },
        });
        expect(wrongSecret.status()).toBe(401);

        await visitor.dispose();
        await member.dispose();
    });

    test("publishes an event when it is due", async ({
        playwright,
        baseURL,
    }) => {
        const { scheduledEventSlug } = readState();
        const visitor = await playwright.request.newContext({ baseURL });
        const cron = await playwright.request.newContext({
            baseURL,
            extraHTTPHeaders: { origin: baseURL ?? "" },
        });
        const secret = process.env.CRON_SECRET;
        const pageStatus = async () =>
            (await visitor.get(`/evenementen/${scheduledEventSlug}`)).status();

        // Also puts the 404 in the page cache, which publishing has to refresh.
        expect(await pageStatus()).toBe(404);

        if (!secret) await loginViaApi(cron, USERS.admin.email);

        const run = () =>
            cron.get(RUN_JOBS, {
                headers: secret ? { authorization: `Bearer ${secret}` } : {},
            });

        expect((await run()).status()).toBe(200);
        expect(await pageStatus()).toBe(200);

        // The unpublish planned for tomorrow has to wait.
        expect((await run()).status()).toBe(200);
        expect(await pageStatus()).toBe(200);

        await visitor.dispose();
        await cron.dispose();
    });
});

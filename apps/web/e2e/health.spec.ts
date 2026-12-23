import { expect, test } from "@playwright/test";

test("the health endpoints answer", async ({ request }) => {
    for (const path of ["/api/health", "/api/health/db"]) {
        const res = await request.get(path);
        expect(res.status()).toBe(200);
        expect(await res.json()).toEqual({ status: "ok" });
    }
});

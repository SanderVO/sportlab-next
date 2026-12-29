import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

/**
 * Which server the tests start (see also e2e/global-setup.ts):
 * - "dev" (default, local): `next dev`. Payload syncs the database schema from the config.
 * - "start" (CI): `next start` on an existing production build (`next build`). Payload runs the
 *   migrations instead, so a PR that changes the schema without a migration fails.
 */
export const E2E_SERVER = process.env.E2E_SERVER === "start" ? "start" : "dev";

/**
 * End-to-end tests for the member zone. Run with `pnpm web test:e2e` (see README).
 * Uses a running server on baseURL if there is one, otherwise starts one (E2E_SERVER).
 */
export default defineConfig({
    testDir: "./e2e",
    globalSetup: "./e2e/global-setup.ts",
    // One worker: the tests share a few e2e users, and Payload rewrites a user's whole `sessions`
    // list on every login and logout, so parallel logins of the same user can drop each other's
    // session. It also keeps a cold `next dev` from being flooded with first compiles.
    workers: 1,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    // next dev compiles each route on first visit.
    timeout: 60_000,
    expect: { timeout: 15_000 },
    // In CI: annotations on the PR, plus an HTML report the workflow uploads when tests fail.
    reporter: process.env.CI
        ? [["github"], ["html", { open: "never" }]]
        : "list",
    use: {
        baseURL,
        locale: "nl-NL",
        timezoneId: "Europe/Amsterdam",
        trace: "retain-on-failure",
    },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },
    ],
    webServer: process.env.E2E_BASE_URL
        ? undefined
        : {
              // Not through turbo: Playwright couldn't stop the server it starts.
              command:
                  E2E_SERVER === "start"
                      ? "pnpm exec next start"
                      : "pnpm --filter @sportlab/design-tokens build && pnpm exec next dev",
              url: `${baseURL}/api/health`,
              reuseExistingServer: !process.env.CI,
              timeout: 240_000,
              // Emails go to Mailpit (e2e/mailpit.ts), never to a real inbox: an empty Resend key
              // also overrides the one in an env file.
              env: {
                  RESEND_API_KEY: "",
                  SMTP_HOST: process.env.SMTP_HOST ?? "localhost",
                  SMTP_PORT: process.env.SMTP_PORT ?? "1025",
              },
              stdout: "ignore",
              stderr: "pipe",
          },
});

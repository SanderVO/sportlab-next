import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { E2E_SERVER } from "../playwright.config";
import { E2E_PASSWORD, STATE_FILE } from "./fixtures";

/**
 * Seeds the e2e users and a reset-password token (scripts/e2e-seed.ts) before the tests run.
 * Against a production server the seed runs as production too: Payload then applies the
 * migrations first (prodMigrations) instead of syncing the schema, like the server will.
 */
export default function globalSetup() {
    execFileSync("pnpm", ["exec", "payload", "run", "scripts/e2e-seed.ts"], {
        cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
        env: {
            ...process.env,
            E2E_STATE_FILE: STATE_FILE,
            E2E_PASSWORD,
            ...(E2E_SERVER === "start" ? { NODE_ENV: "production" } : {}),
        },
        stdio: "inherit",
    });
}

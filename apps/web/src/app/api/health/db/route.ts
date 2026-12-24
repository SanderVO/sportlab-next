import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";

// For monitoring, not for Coolify: that uses /api/health, so a database outage doesn't take the
// container out of service.
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 3000;

/** Uses the app's own pool, so it also fails when every connection is taken. */
const queryDatabase = async () => {
    const payload = await getPayload({ config });

    await payload.db.pool.query("select 1");
};

// Shared by simultaneous requests, so calling this a lot can't fill the pool.
let running: Promise<void> | null = null;

export async function GET() {
    running ??= queryDatabase().finally(() => {
        running = null;
    });

    let timer: NodeJS.Timeout | undefined;

    try {
        await Promise.race([
            running,
            new Promise((_, reject) => {
                timer = setTimeout(
                    () => reject(new Error("The database didn't answer")),
                    TIMEOUT_MS,
                );
            }),
        ]);

        return NextResponse.json({ status: "ok" });
    } catch (err) {
        console.error("Database health check failed", err);

        return NextResponse.json({ status: "error" }, { status: 503 });
    } finally {
        clearTimeout(timer);
    }
}

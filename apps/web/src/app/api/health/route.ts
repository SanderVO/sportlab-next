import { NextResponse } from "next/server";

// Liveness only: deliberately skips the DB so a DB outage doesn't restart the app. /api/health/db checks the DB.
export const dynamic = "force-dynamic";

export function GET() {
    return NextResponse.json({ status: "ok" });
}

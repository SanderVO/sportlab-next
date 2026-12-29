import { cancelRegistration } from "@/utilities/eventRegistration";
import { message } from "@/utilities/messages";
import config from "@payload-config";
import { NextResponse, type NextRequest } from "next/server";
import { getPayload } from "payload";
import {
    isJsonRequest,
    NO_STORE_HEADERS,
    signupErrorResponse,
} from "../helpers";

export async function POST(request: NextRequest): Promise<NextResponse> {
    if (!isJsonRequest(request)) {
        return NextResponse.json(
            { ok: false, error: message("nl", "eventSignupInvalidRequest") },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    let body: { id?: unknown; token?: unknown } | null = null;

    try {
        const parsed: unknown = await request.json();

        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            body = parsed as { id?: unknown; token?: unknown };
        }
    } catch {
        body = null;
    }

    if (!body) {
        return NextResponse.json(
            { ok: false, error: message("nl", "eventSignupInvalidRequest") },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const payload = await getPayload({ config });
    const id = typeof body.id === "number" ? body.id : Number.NaN;
    const token = typeof body.token === "string" ? body.token : "";

    try {
        const result = await cancelRegistration(payload, {
            registrationId: id,
            token,
            headers: request.headers,
        });

        return NextResponse.json(result, { headers: NO_STORE_HEADERS });
    } catch (error) {
        return signupErrorResponse(error, "nl");
    }
}

import {
    cancelRegistration,
    getEventSignupStatus,
    registerGuest,
    registerMember,
} from "@/utilities/eventRegistration";
import { languageOf, message } from "@/utilities/messages";
import type { User } from "@/payload-types";
import config from "@payload-config";
import { NextResponse, type NextRequest } from "next/server";
import { getPayload, type PayloadRequest } from "payload";
import {
    isJsonRequest,
    NO_STORE_HEADERS,
    parseEventId,
    signupErrorResponse,
} from "../helpers";

type RouteContext = { params: Promise<{ eventId: string }> };

/** The signed-in member, or null for guests and MCP API keys (those aren't member sessions). */
const memberOf = (user: unknown): User | null => {
    if (!user || typeof user !== "object") return null;
    if (
        "collection" in user &&
        (user as { collection?: unknown }).collection === "payload-mcp-api-keys"
    ) {
        return null;
    }

    return user as User;
};

const readJsonBody = async (
    request: NextRequest,
): Promise<{ ok: true; body: unknown } | { ok: false }> => {
    try {
        return { ok: true, body: await request.json() };
    } catch {
        return { ok: false };
    }
};

export async function GET(
    request: NextRequest,
    { params }: RouteContext,
): Promise<NextResponse> {
    const eventId = parseEventId((await params).eventId);

    if (!eventId) {
        return NextResponse.json(
            { error: message("nl", "eventNotFound") },
            { status: 404, headers: NO_STORE_HEADERS },
        );
    }

    const payload = await getPayload({ config });
    const { user: authUser } = await payload.auth({
        headers: request.headers,
    });
    const status = await getEventSignupStatus(
        payload,
        eventId,
        memberOf(authUser),
    );

    if (!status) {
        return NextResponse.json(
            { error: message("nl", "eventNotFound") },
            { status: 404, headers: NO_STORE_HEADERS },
        );
    }

    return NextResponse.json(status, { headers: NO_STORE_HEADERS });
}

export async function POST(
    request: NextRequest,
    { params }: RouteContext,
): Promise<NextResponse> {
    const eventId = parseEventId((await params).eventId);

    if (!eventId) {
        return NextResponse.json(
            { ok: false, error: message("nl", "eventNotFound") },
            { status: 404, headers: NO_STORE_HEADERS },
        );
    }

    if (!isJsonRequest(request)) {
        return NextResponse.json(
            { ok: false, error: message("nl", "eventSignupInvalidRequest") },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const payload = await getPayload({ config });
    const { user: authUser } = await payload.auth({
        req: request as unknown as PayloadRequest,
        headers: request.headers,
    });
    const user = memberOf(authUser);
    const language = languageOf(user, request.headers);

    try {
        const body = await readJsonBody(request);

        if (!body.ok) {
            return NextResponse.json(
                {
                    ok: false,
                    error: message(language, "eventSignupInvalidRequest"),
                },
                { status: 400, headers: NO_STORE_HEADERS },
            );
        }

        const result = user
            ? await registerMember(payload, {
                  eventId,
                  user,
                  headers: request.headers,
              })
            : await registerGuest(payload, {
                  eventId,
                  input: body.body,
                  headers: request.headers,
              });

        return NextResponse.json(result, { headers: NO_STORE_HEADERS });
    } catch (error) {
        return signupErrorResponse(error, language);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: RouteContext,
): Promise<NextResponse> {
    const eventId = parseEventId((await params).eventId);

    if (!eventId) {
        return NextResponse.json(
            { ok: false, error: message("nl", "eventNotFound") },
            { status: 404, headers: NO_STORE_HEADERS },
        );
    }

    if (!isJsonRequest(request)) {
        return NextResponse.json(
            { ok: false, error: message("nl", "eventSignupInvalidRequest") },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const payload = await getPayload({ config });
    const { user: authUser } = await payload.auth({
        req: request as unknown as PayloadRequest,
        headers: request.headers,
    });
    const user = memberOf(authUser);
    const language = languageOf(user, request.headers);

    if (!user) {
        return NextResponse.json(
            { ok: false, error: message(language, "notSignedIn") },
            { status: 401, headers: NO_STORE_HEADERS },
        );
    }

    try {
        const result = await cancelRegistration(payload, {
            eventId,
            user,
            headers: request.headers,
        });

        return NextResponse.json(result, { headers: NO_STORE_HEADERS });
    } catch (error) {
        return signupErrorResponse(error, language);
    }
}

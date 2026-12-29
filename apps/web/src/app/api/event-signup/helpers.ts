import { signupResultForError } from "@/utilities/eventRegistration";
import type { Language } from "@/utilities/messages";
import { NextResponse, type NextRequest } from "next/server";
import { APIError } from "payload";

export const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

export const parseEventId = (value: string): number | null => {
    if (!/^\d+$/.test(value)) return null;

    const id = Number(value);

    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export const isJsonRequest = (request: NextRequest): boolean => {
    const contentType = request.headers.get("content-type") ?? "";

    return (
        contentType.split(";")[0]?.trim().toLowerCase() === "application/json"
    );
};

export const signupErrorResponse = (
    error: unknown,
    language: Language,
): NextResponse => {
    if (!(error instanceof APIError && error.isPublic)) {
        console.error(
            "[event-signup]",
            error instanceof Error ? error.name : "unknown error",
        );
    }

    const { result, status } = signupResultForError(error, language);

    return NextResponse.json(result, {
        status,
        headers: NO_STORE_HEADERS,
    });
};

import { getClientSideURL } from "@/utilities/getURL";

type AuthResult = { ok: true } | { ok: false; status: number };

/** POSTs to a Payload auth endpoint on the users collection. Payload's messages follow the browser's language, so callers map the status to their own text. */
export async function postAuth(
    endpoint: "login" | "logout" | "forgot-password" | "reset-password",
    body?: Record<string, unknown>,
): Promise<AuthResult> {
    try {
        const res = await fetch(`${getClientSideURL()}/api/users/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: body ? JSON.stringify(body) : undefined,
        });

        return res.ok ? { ok: true } : { ok: false, status: res.status };
    } catch {
        return { ok: false, status: 0 };
    }
}

export const isValidEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

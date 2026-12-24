"use server";

import configPromise from "@payload-config";
import { cookies, headers } from "next/headers";
import { getPayload } from "payload";
import { generatePayloadCookie } from "payload/shared";

import { carryOverChosenLanguage } from "@/i18n/accountLanguage";
import type { User } from "@/payload-types";

export type LoginResult =
    | { ok: true }
    | { ok: false; error: "credentials" | "rateLimited" | "generic" };

/**
 * Member-zone login. Checks the password through Payload (same `users` collection and token as
 * the admin and the app), then sets the auth cookie itself so "Ingelogd blijven" can decide its
 * lifetime: remembered keeps the token's expiry (30 days, shorter for staff),
 * otherwise it's a session cookie that the browser drops when it closes.
 */
export async function loginMember({
    email,
    password,
    remember,
}: {
    email: string;
    password: string;
    remember: boolean;
}): Promise<LoginResult> {
    if (typeof email !== "string" || typeof password !== "string") {
        return { ok: false, error: "credentials" };
    }

    const payload = await getPayload({ config: configPromise });
    const authConfig = payload.collections.users.config.auth;

    let token: string | undefined;
    let exp: number | undefined;
    let user: User | undefined;

    try {
        ({ token, exp, user } = await payload.login({
            collection: "users",
            data: { email: email.trim(), password },
            // For the limit per IP address (Users/hooks/limitAuthAttempts.ts).
            req: { headers: await headers() },
        }));
    } catch (error) {
        // Wrong credentials and a locked account (both 401 in Payload) get the same answer.
        const name = (error as Error | undefined)?.name;
        if (name === "AuthenticationError" || name === "LockedAuth") {
            return { ok: false, error: "credentials" };
        }

        if ((error as { status?: number } | undefined)?.status === 429) {
            return { ok: false, error: "rateLimited" };
        }

        payload.logger.error({ err: error, msg: "Member login failed" });
        return { ok: false, error: "generic" };
    }

    if (!token) return { ok: false, error: "generic" };

    if (user) await carryOverChosenLanguage(payload, user);

    const cookie = generatePayloadCookie({
        collectionAuthConfig: authConfig,
        cookiePrefix: payload.config.cookiePrefix,
        returnCookieAsObject: true,
        token,
    });

    (await cookies()).set({
        name: cookie.name,
        value: token,
        httpOnly: true,
        path: "/",
        domain: cookie.domain,
        secure: cookie.secure,
        sameSite: cookie.sameSite?.toLowerCase() as
            | "strict"
            | "lax"
            | "none"
            | undefined,
        // No expiry = session cookie. The token itself still expires after tokenExpiration.
        // When remembered, the cookie lives as long as the token: 30 days, shorter for staff.
        ...(remember && exp ? { expires: new Date(exp * 1000) } : {}),
    });

    return { ok: true };
}

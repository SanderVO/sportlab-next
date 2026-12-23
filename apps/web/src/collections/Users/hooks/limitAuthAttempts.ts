import {
    APIError,
    type CollectionAfterOperationHook,
    type CollectionBeforeOperationHook,
} from "payload";

import { getClientIp } from "@/utilities/clientIp";
import { languageOf, message } from "@/utilities/messages";

/**
 * Per IP address, for every way in (member-zone login, REST and GraphQL). Payload only locks a
 * single account, which doesn't stop one password being tried on many accounts. High enough for
 * members who share the gym's wifi: only failed logins count.
 */
const MAX_ATTEMPTS = 20;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED = 10_000;

// In-memory: resets on restart and is per instance (the site runs as one container).
const attempts = new Map<string, { count: number; resetAt: number }>();

const keyOf = (operation: string, headers: Headers): string | null => {
    const ip = getClientIp(headers);

    return ip && `${operation}:${ip}`;
};

/** Counts the attempt before the password is checked, so parallel requests can't slip through. */
export const limitAuthAttempts: CollectionBeforeOperationHook = ({
    operation,
    req,
}) => {
    if (operation !== "login" && operation !== "forgotPassword") return;

    const key = keyOf(operation, req.headers);

    // Scripts and seeds that use the local API have no client address.
    if (!key) return;

    const now = Date.now();
    const current = attempts.get(key);

    if (!current || current.resetAt <= now) {
        attempts.delete(key);

        // Insertion order is expiry order: drop what expired, and the oldest when it gets too big.
        for (const [oldKey, { resetAt }] of attempts) {
            if (resetAt > now && attempts.size < MAX_TRACKED) break;
            attempts.delete(oldKey);
        }

        attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
        return;
    }

    if (current.count >= MAX_ATTEMPTS) {
        throw new APIError(
            message(languageOf(null, req.headers), "tooManyAttempts"),
            429,
            undefined,
            true,
        );
    }

    current.count++;
};

/** A successful login doesn't count. */
export const forgetSuccessfulLogin: CollectionAfterOperationHook = ({
    operation,
    req,
    result,
}) => {
    if (operation === "login") {
        const key = keyOf(operation, req.headers);
        const current = key ? attempts.get(key) : undefined;

        if (current && current.count > 0) current.count--;
    }

    return result;
};

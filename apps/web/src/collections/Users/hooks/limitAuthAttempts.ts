import {
    APIError,
    type CollectionAfterOperationHook,
    type CollectionBeforeOperationHook,
} from "payload";

import { createAttemptLimit } from "@/utilities/attemptLimit";
import { getClientIp } from "@/utilities/clientIp";
import { languageOf, message } from "@/utilities/messages";

/**
 * Per IP address, for every way in (member-zone login, REST and GraphQL). Payload only locks a
 * single account, which doesn't stop one password being tried on many accounts. High enough for
 * members who share the gym's wifi: only failed logins count.
 */
const attempts = createAttemptLimit({ max: 20, windowMs: 15 * 60 * 1000 });

const keyOf = (operation: string, headers: Headers): string | null => {
    const ip = getClientIp(headers);

    return ip && `${operation}:${ip}`;
};

export const limitAuthAttempts: CollectionBeforeOperationHook = ({
    operation,
    req,
}) => {
    if (operation !== "login" && operation !== "forgotPassword") return;

    const key = keyOf(operation, req.headers);

    // Scripts and seeds that use the local API have no client address.
    if (!key || attempts.take(key)) return;

    throw new APIError(
        message(languageOf(null, req.headers), "tooManyAttempts"),
        429,
        undefined,
        true,
    );
};

/** A successful login doesn't count. */
export const forgetSuccessfulLogin: CollectionAfterOperationHook = ({
    operation,
    req,
    result,
}) => {
    if (operation === "login") {
        const key = keyOf(operation, req.headers);

        if (key) attempts.refund(key);
    }

    return result;
};

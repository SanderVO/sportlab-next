import { verifyTurnstileToken } from "@/utilities/turnstile";
import type { CollectionBeforeValidateHook } from "payload";

/**
 * Rejects public form submissions that don't carry a valid Cloudflare Turnstile token.
 * Fails closed in production when TURNSTILE_SECRET_KEY is missing; skipped in development.
 */
export const verifyTurnstile: CollectionBeforeValidateHook = async ({
    data,
    operation,
    req,
}) => {
    // Server-side code (seeds, imports) creates submissions through the local API.
    if (operation !== "create" || req.payloadAPI === "local") return data;

    await verifyTurnstileToken({
        headers: req.headers,
        logger: req.payload.logger,
    });

    return data;
};

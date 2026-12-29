import { TURNSTILE_HEADER } from "@/hooks/turnstileHeader";
import { languageOf, message } from "@/utilities/messages";
import { APIError } from "payload";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type Logger = {
    error: (error: unknown, message?: string) => void;
};

/**
 * Rejects submissions that don't carry a valid Cloudflare Turnstile token.
 * Fails closed in production when TURNSTILE_SECRET_KEY is missing; skipped in development.
 */
export const verifyTurnstileToken = async ({
    headers,
    logger,
}: {
    headers: Headers;
    logger: Logger;
}): Promise<void> => {
    const secret = process.env.TURNSTILE_SECRET_KEY;

    if (!secret) {
        if (process.env.NODE_ENV === "production") {
            logger.error(
                "TURNSTILE_SECRET_KEY is not set: rejecting form submission",
            );
            throw new APIError(
                message(languageOf(null, headers), "turnstileUnavailable"),
                503,
            );
        }

        return;
    }

    const token = headers.get(TURNSTILE_HEADER);

    if (!token) {
        throw new APIError(
            message(languageOf(null, headers), "turnstileRequired"),
            400,
        );
    }

    const body = new URLSearchParams({ secret, response: token });
    const ip =
        headers.get("cf-connecting-ip") ??
        headers.get("x-forwarded-for")?.split(",")[0]?.trim();

    if (ip) body.set("remoteip", ip);

    let success = false;

    try {
        const res = await fetch(VERIFY_URL, {
            method: "POST",
            body,
            signal: AbortSignal.timeout(5000),
        });

        success = res.ok && Boolean((await res.json()).success);
    } catch (error) {
        logger.error({ err: error }, "Turnstile verification failed");
    }

    if (!success) {
        throw new APIError(
            message(languageOf(null, headers), "turnstileFailed"),
            400,
        );
    }
};

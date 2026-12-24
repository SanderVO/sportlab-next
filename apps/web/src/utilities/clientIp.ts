/**
 * The visitor's IP address, or null when no proxy header says (for example a local API call).
 * Prefers Cloudflare's overwritten CF-Connecting-IP header and the proxy-set X-Real-IP before
 * the client-supplied X-Forwarded-For chain.
 */
export const getClientIp = (headers: Headers): string | null =>
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    null;

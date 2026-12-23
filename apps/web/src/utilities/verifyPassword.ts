import { pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(pbkdf2);

/**
 * Payload's stored hash formats (payload/dist/auth/strategies/local/generatePasswordSaltHash.js).
 * Payload doesn't export its own check, and logging in to check a password would start a session.
 * A format that isn't listed here never matches.
 */
const FORMATS = [
    { prefix: "pbkdf2-sha256-v1:", iterations: 600_000, keyLength: 32 },
    { prefix: "pbkdf2-sha256-100k-v1:", iterations: 100_000, keyLength: 32 },
    // Accounts that haven't logged in since Payload added the prefixes.
    { prefix: "", iterations: 25_000, keyLength: 512 },
];

export const verifyPassword = async (
    password: string,
    stored: { hash?: string | null; salt?: string | null } | null,
): Promise<boolean> => {
    const { hash, salt } = stored ?? {};

    if (!hash || !salt) return false;

    const format = FORMATS.find(({ prefix }) => hash.startsWith(prefix));

    if (!format) return false;

    const expected = Buffer.from(hash.slice(format.prefix.length), "hex");
    const actual = await derive(
        password,
        salt,
        format.iterations,
        format.keyLength,
        "sha256",
    );

    return (
        actual.length === expected.length && timingSafeEqual(actual, expected)
    );
};

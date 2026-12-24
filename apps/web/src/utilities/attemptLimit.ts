const MAX_TRACKED = 10_000;

/**
 * Counts attempts per key within a fixed window. In-memory: resets on restart and is per instance
 * (the site runs as one container).
 */
export const createAttemptLimit = ({
    max,
    windowMs,
}: {
    max: number;
    windowMs: number;
}) => {
    const attempts = new Map<string, { count: number; resetAt: number }>();

    return {
        /**
         * False when the limit is reached. Call it before checking the password, so parallel
         * requests can't slip through.
         */
        take(key: string): boolean {
            const now = Date.now();
            const current = attempts.get(key);

            if (current && current.resetAt > now) {
                if (current.count >= max) return false;

                current.count++;
                return true;
            }

            attempts.delete(key);

            // Insertion order is expiry order: drop what expired, and the oldest when it gets too big.
            for (const [oldKey, { resetAt }] of attempts) {
                if (resetAt > now && attempts.size < MAX_TRACKED) break;
                attempts.delete(oldKey);
            }

            attempts.set(key, { count: 1, resetAt: now + windowMs });
            return true;
        },
        /** Gives an attempt back, for when it succeeded. */
        refund(key: string): void {
            const current = attempts.get(key);

            if (current && current.count > 0) current.count--;
        },
    };
};

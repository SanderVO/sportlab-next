import { timingSafeEqual } from "node:crypto";

/** True when the Authorization header carries `Bearer <CRON_SECRET>`, compared in constant time. */
export const isValidCronSecret = (header: string | null): boolean => {
    const secret = process.env.CRON_SECRET;

    if (!secret || !header) return false;

    const expected = Buffer.from(`Bearer ${secret}`);
    const received = Buffer.from(header);

    return (
        expected.length === received.length &&
        timingSafeEqual(expected, received)
    );
};

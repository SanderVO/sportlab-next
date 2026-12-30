import type { Media } from "@/payload-types";

/** What a part accepts as "the image": a Payload Media doc, its id, a URL, or nothing. */
export type MemberImageInput = Media | number | string | null | undefined;

/**
 * The URL of a Payload Media doc (or a plain URL string), the way the public site's ImageMedia
 * gets it. null when there is no usable image, so the caller can show its own fallback.
 *
 * A plain module on purpose: server components (CoachAvatar) call it directly, while
 * MemberImage is a client component because it passes a `loader` function to next/image.
 */
export function memberImageSrc(image: MemberImageInput): string | null {
    if (typeof image === "string") return encodeURI(image);
    if (typeof image === "object" && image !== null) {
        return image.url ? encodeURI(image.url) : null;
    }
    return null;
}

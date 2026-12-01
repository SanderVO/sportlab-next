import type { LinkProps } from "../ui/Link";

/** The href a Payload link field points to (same rules as CMSLink). */
export const hrefForLink = (
    link?: Pick<LinkProps, "reference" | "type" | "url"> | null,
): string | undefined => {
    if (!link) return undefined;

    const { reference, type, url } = link;

    const rawHref =
        type === "reference" &&
        typeof reference?.value === "object" &&
        reference.value.slug
            ? `${
                  reference?.relationTo !== "pages"
                      ? `/${reference?.relationTo === "users" ? "team" : reference?.relationTo}`
                      : ""
              }/${reference.value.slug === "home" ? "" : reference.value.slug}`
            : url;

    // Ensure custom URLs always have a protocol so Next.js doesn't treat
    // them as relative paths (e.g. "example.com" → "https://example.com").
    return type === "custom" &&
        rawHref &&
        !/^[a-zA-Z][a-zA-Z0-9+\-.]*:/.test(rawHref) &&
        !rawHref.startsWith("/")
        ? `https://${rawHref}`
        : (rawHref ?? undefined);
};

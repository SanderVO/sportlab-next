import { formatAddress } from "@/utilities/eventPlace";
import { toAbsoluteUrl } from "@/utilities/getURL";
import type { Payload } from "payload";

export type EmailFooter = {
    address: string;
    socials: Array<{ label: string; url: string }>;
};

const SOCIALS = [
    { label: "Instagram", domain: "instagram.com" },
    { label: "Facebook", domain: "facebook.com" },
];

const FALLBACK: EmailFooter = { address: "Groningen", socials: [] };

const hostOf = (url: string): string | null =>
    URL.canParse(url) ? new URL(url).hostname : null;

/** The address and social links from the Organization settings, for under every email. */
export const loadEmailFooter = async (
    payload: Payload | undefined,
): Promise<EmailFooter> => {
    if (!payload) return FALLBACK;

    try {
        const { address, sameAs } = await payload.findGlobal({
            slug: "organization",
            depth: 0,
            select: { address: true, sameAs: true },
            overrideAccess: true,
        });
        const urls = (sameAs ?? []).flatMap(
            ({ url }) => toAbsoluteUrl(url) ?? [],
        );
        const socials = SOCIALS.flatMap(({ label, domain }) => {
            const url = urls.find((candidate) => {
                const host = hostOf(candidate);

                return host === domain || host?.endsWith(`.${domain}`);
            });

            return url ? { label, url } : [];
        });

        return { address: formatAddress(address) || FALLBACK.address, socials };
    } catch (error) {
        // An email without social links beats no email.
        payload.logger.error({
            err: error,
            msg: "Could not load the organization for the email footer",
        });

        return FALLBACK;
    }
};

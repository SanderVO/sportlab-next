import RichText from "@/components/RichText";
import type { Footer } from "@/payload-types";
import { getCachedGlobal } from "@/utilities/getGlobals";
import { CMSLink } from "../ui/Link";

const platformLabels: Record<string, string> = {
    facebook: "Facebook",
    twitter: "X",
    instagram: "Instagram",
    youtube: "YouTube",
    tiktok: "TikTok",
};

const footerLink =
    "text-text-on-panel-muted no-underline hover:text-white hover:underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

/**
 * SiteChrome footer (`.hp-footer.hp-on-dark`): an ink band with the brand
 * column and the footer columns from Payload, then a line-panel rule with the
 * copyright. Headings are spaced caps, links text-on-panel-muted (white on
 * hover). No campaign in the chrome and no icons: social links are words.
 */
export async function Footer() {
    const footerData: Footer = (await getCachedGlobal("footer", 1)) as Footer;

    const socialLinks = footerData.socialMediaLinks ?? [];

    return (
        <footer className="tone-chrome bg-ink pt-space-80 pb-space-32 text-text-on-panel-muted">
            <div className="hp-wrap">
                <div className="grid grid-cols-1 gap-space-32 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,1fr))]">
                    <div className="flex flex-col items-start gap-5">
                        <span className="type-hp-wordmark-l text-white">
                            SPORTLAB
                        </span>

                        {footerData.description && (
                            <p className="type-hp-small m-0 max-w-[260px] text-text-on-panel-muted">
                                {footerData.description}
                            </p>
                        )}

                        {footerData.contactText && (
                            <RichText
                                data={footerData.contactText}
                                enableProse={false}
                                enableGutter={false}
                                bodyClassName="type-hp-small text-text-on-panel-muted"
                                className="[&>*+*]:mt-2.5! [&_a]:font-normal! [&_a]:text-text-on-panel-muted! [&_a]:no-underline! [&_a:hover]:text-white! [&_a:hover]:underline!"
                            />
                        )}

                        {footerData.link && hrefLabel(footerData) && (
                            <CMSLink
                                {...footerData.link}
                                label={footerData.link.label || footerData.title}
                                variant="link"
                                className="text-white"
                            />
                        )}

                        {socialLinks.length > 0 && (
                            <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0">
                                {socialLinks.map((link, index) => (
                                    <li key={link.id ?? index}>
                                        <a
                                            href={link.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`type-hp-label ${footerLink}`}
                                        >
                                            {platformLabels[link.platform] ??
                                                link.platform}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {footerData.footerColumns?.map((column) => (
                        <div key={column.id}>
                            <h3 className="type-hp-label m-0 mb-4 tracking-[0.2em] text-text-on-panel-eyebrow">
                                {column.columnTitle}
                            </h3>

                            {column.contentType === "richText" ? (
                                column.richText ? (
                                    <RichText
                                        data={column.richText}
                                        enableProse={false}
                                        enableGutter={false}
                                        bodyClassName="type-hp-small text-text-on-panel-muted"
                                        className="[&>*+*]:mt-1.5! [&_a]:font-normal! [&_a]:text-text-on-panel-muted! [&_a]:no-underline! [&_a:hover]:text-white! [&_a:hover]:underline! [&_strong]:text-white"
                                    />
                                ) : null
                            ) : (
                                <ul className="type-hp-small m-0 flex list-none flex-col gap-2.5 p-0">
                                    {column.links?.map((linkItem) =>
                                        linkItem.link?.label ? (
                                            <li key={linkItem.id}>
                                                <CMSLink
                                                    {...linkItem.link}
                                                    labelColor={null}
                                                    variant="footer"
                                                    className={footerLink}
                                                />
                                            </li>
                                        ) : null,
                                    )}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>

                <div className="type-hp-caption mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line-panel pt-6">
                    <span>
                        &copy; {new Date().getFullYear()} Sportlab Groningen
                    </span>
                </div>
            </div>
        </footer>
    );
}

// The contact link only renders when it has somewhere to go.
const hrefLabel = (footerData: Footer) =>
    Boolean(
        (footerData.link?.type === "reference" && footerData.link.reference) ||
            (footerData.link?.type === "custom" && footerData.link.url),
    );

import { getServerSideURL } from "@/utilities/getURL";
import type { Language } from "@/utilities/messages";
import {
    escapeHtml,
    eyebrow,
    heading,
    signOff,
    tableAttributes,
} from "./blocks";
import type { EmailFooter } from "./footer";
import { colors, fonts, radiusCard } from "./tokens";

const copy = {
    nl: {
        questions: "Vragen? Beantwoord deze e-mail gewoon, dan lezen we mee.",
    },
    en: {
        questions: "Questions? Just reply to this email.",
    },
} as const;

// Fills the inbox preview, so mail clients don't add the first words of the email to it.
const PREVIEW_PADDING = "&zwnj;&nbsp;".repeat(80);

const wordmark = (size: number, color: string) =>
    `<span style="font-family:${fonts.wordmark};font-weight:400;font-size:${size}px;line-height:${size}px;letter-spacing:0.13em;color:${color};white-space:nowrap;">SPORTLAB</span>`;

const socialLinks = ({ socials }: EmailFooter) => {
    const style = `font-family:${fonts.label};font-weight:700;font-size:11px;line-height:18px;letter-spacing:0.2em;text-transform:uppercase;`;

    return socials
        .map(
            ({ label, url }) =>
                `<a href="${escapeHtml(url)}" style="${style}color:${colors.ink};text-decoration:none;">${label}</a>`,
        )
        .join(`<span style="${style}color:${colors.textMuted};"> · </span>`);
};

const footerBlock = (
    footer: EmailFooter,
    language: Language,
    reason: string,
) => {
    const style = `margin:0;font-family:${fonts.sans};font-size:12px;line-height:18px;color:${colors.textMuted};`;
    const siteUrl = getServerSideURL();
    const siteName = siteUrl.replace(/^https?:\/\/(www\.)?/, "");

    return `<table ${tableAttributes} width="100%">
<tr><td class="sl-px" style="padding:28px 40px 0;"><table ${tableAttributes} width="100%"><tr><td class="sl-stack" valign="middle" style="padding:0 0 8px;">${wordmark(18, colors.ink)}</td><td class="sl-stack" align="right" valign="middle" style="padding:0 0 8px;">${socialLinks(footer)}</td></tr></table></td></tr>
<tr><td class="sl-px" style="padding:8px 40px 0;"><p style="${style}">${copy[language].questions}<br>Sportlab · ${escapeHtml(footer.address)} · <a href="${escapeHtml(siteUrl)}" style="color:${colors.ink};text-decoration:underline;">${escapeHtml(siteName)}</a></p></td></tr>
<tr><td class="sl-px" style="padding:12px 40px 32px;"><p style="${style}">${reason}</p></td></tr>
</table>`;
};

/** The one look of every email: ink header, light card and a small footer (design system: Email). */
export const emailShell = ({
    language = "nl",
    preview,
    content,
    reason,
    footer,
}: {
    language?: Language;
    /** The line mail clients show next to the subject, about 90 characters. */
    preview?: string;
    /** The HTML in the card. */
    content: string;
    /** Why someone gets this email. */
    reason: string;
    footer: EmailFooter;
}): string => `<!DOCTYPE html>
<html lang="${language}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Sportlab</title>
<!--[if !mso]><!--><link href="https://fonts.googleapis.com/css2?family=Archivo:wght@700&amp;family=Bebas+Neue&amp;family=Poppins:wght@400;600;700&amp;display=swap" rel="stylesheet"><!--<![endif]-->
<style>
:root { color-scheme: light; }
table { border-collapse: separate; }
@media (max-width: 600px) {
  .sl-outer { padding: 0 !important; }
  .sl-px { padding-left: 24px !important; padding-right: 24px !important; }
  .sl-label { width: 92px !important; padding-right: 12px !important; }
  .sl-stack { display: block !important; width: 100% !important; text-align: left !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background-color:${colors.surfacePage};">
${preview ? `<div data-skip-in-text="true" style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0;mso-hide:all;">${preview}${PREVIEW_PADDING}</div>` : ""}
<table ${tableAttributes} width="100%" bgcolor="${colors.surfacePage}" style="background-color:${colors.surfacePage};"><tr><td align="center" class="sl-outer" style="padding:32px 16px;">
<table ${tableAttributes} width="600" style="width:100%;max-width:600px;">
<tr><td><table ${tableAttributes} width="100%" bgcolor="${colors.ink}" style="background-color:${colors.ink};border-radius:${radiusCard} ${radiusCard} 0 0;"><tr><td class="sl-px" style="padding:24px 40px;">${wordmark(22, colors.white)}</td><td align="right" class="sl-px" style="padding:24px 40px;font-family:${fonts.label};font-weight:700;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${colors.textOnPanelEyebrow};">Groningen</td></tr></table></td></tr>
<tr><td class="sl-px" bgcolor="${colors.warmWhite}" style="background-color:${colors.warmWhite};padding:40px 40px 36px;border-radius:0 0 ${radiusCard} ${radiusCard};">
${content}
</td></tr>
<tr><td>${footerBlock(footer, language, reason)}</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

/** An email that Sportlab writes itself: eyebrow, heading, blocks and sign-off. */
export const emailLayout = ({
    eyebrow: eyebrowText,
    heading: headingText,
    blocks,
    language,
    ...shell
}: {
    language: Language;
    preview: string;
    eyebrow: string;
    heading: string;
    /** Blocks from `blocks.ts`, in order. */
    blocks: string[];
    reason: string;
    footer: EmailFooter;
}): string =>
    emailShell({
        ...shell,
        language,
        content: [
            eyebrow(eyebrowText),
            heading(headingText),
            ...blocks,
            signOff(language),
        ].join("\n"),
    });

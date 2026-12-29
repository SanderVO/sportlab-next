import type { Language } from "@/utilities/messages";
import { colors, fonts, radiusCard } from "./tokens";

/**
 * The content blocks of the design system's Email component. Everything is a table with inline
 * styles, because that is what mail clients keep. Texts are HTML: escape what people entered.
 */

export const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

export const tableAttributes = `role="presentation" cellpadding="0" cellspacing="0" border="0"`;

export const labelStyle = `font-family:${fonts.label};font-weight:700;font-size:11px;text-transform:uppercase;color:${colors.textMuted};`;

export const paragraphStyle = `margin:0 0 16px;font-family:${fonts.sans};font-weight:400;font-size:15px;line-height:24px;color:${colors.textBody};`;

export const linkStyle = `color:${colors.ink};font-weight:600;text-decoration:underline;`;

const noteStyle = `margin:0 0 16px;font-family:${fonts.sans};font-weight:400;font-size:13px;line-height:20px;color:${colors.textMuted};`;

export const eyebrow = (text: string): string =>
    `<p style="margin:0 0 12px;${labelStyle}line-height:16px;letter-spacing:0.2em;">${text}</p>`;

export const heading = (text: string): string =>
    `<h1 style="margin:0 0 16px;font-family:${fonts.sans};font-weight:700;font-size:28px;line-height:34px;color:${colors.ink};">${text}</h1>`;

export const paragraph = (html: string): string =>
    `<p style="${paragraphStyle}">${html}</p>`;

export const strong = (html: string): string =>
    `<strong style="font-weight:600;color:${colors.ink};">${html}</strong>`;

/** "Hoi Lisa, je …", or "Je …" when the name isn't known. */
export const greeting = (
    language: Language,
    name: string | null | undefined,
    sentence: string,
): string =>
    name?.trim()
        ? `${language === "en" ? "Hi" : "Hoi"} ${escapeHtml(name.trim())}, ${sentence}`
        : sentence.charAt(0).toUpperCase() + sentence.slice(1);

/** THE action, one per email. Outlook ignores padding on links, so it gets its own VML button. */
export const button = (url: string, label: string): string => {
    const href = escapeHtml(url);
    const outlookWidth = Math.round(label.length * 8.6 + 56);

    return `<table ${tableAttributes} style="margin:8px 0 24px;"><tr><td>
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${href}" style="height:48px;v-text-anchor:middle;width:${outlookWidth}px;" arcsize="50%" stroke="f" fillcolor="${colors.cta}"><w:anchorlock/><center style="color:${colors.onCta};font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${label}</center></v:roundrect><![endif]-->
<!--[if !mso]><!--><a href="${href}" target="_blank" style="display:inline-block;background-color:${colors.cta};color:${colors.onCta};font-family:${fonts.sans};font-size:15px;font-weight:600;line-height:48px;height:48px;padding:0 28px;border-radius:999px;text-decoration:none;white-space:nowrap;-webkit-text-size-adjust:none;">${label}</a><!--<![endif]-->
</td></tr></table>`;
};

export type Detail = { label: string; value: string };

/** The facts to act on. `class="sl-label"` also tells the plain-text version where a label ends. */
export const detailList = (details: Detail[]): string => {
    const rows = details
        .map(({ label, value }, index) => {
            const border = index === 0 ? "none" : `1px solid ${colors.line}`;

            return `<tr><td valign="top" width="128" class="sl-label" style="width:128px;padding:12px 16px 12px 0;border-top:${border};${labelStyle}line-height:20px;letter-spacing:0.16em;">${label}</td><td valign="top" style="padding:12px 0;border-top:${border};font-family:${fonts.sans};font-weight:600;font-size:15px;line-height:20px;color:${colors.ink};">${value}</td></tr>`;
        })
        .join("");

    return `<table ${tableAttributes} width="100%" bgcolor="${colors.sand}" style="background-color:${colors.sand};border-radius:${radiusCard};margin:8px 0 24px;"><tr><td style="padding:8px 24px;"><table ${tableAttributes} width="100%">${rows}</table></td></tr></table>`;
};

export const note = (html: string): string =>
    `<p style="${noteStyle}">${html}</p>`;

export const textLink = (url: string, label: string): string =>
    `<a href="${escapeHtml(url)}" style="${linkStyle}">${label}</a>`;

/** The raw link, for account emails only. */
export const fallbackLink = (url: string, intro: string): string => {
    const href = escapeHtml(url);

    return `<p style="margin:0 0 16px;font-family:${fonts.sans};font-size:12px;line-height:18px;color:${colors.textMuted};">${intro}<br><a href="${href}" style="color:${colors.ink};text-decoration:underline;word-break:break-all;">${href}</a></p>`;
};

export const signOff = (language: Language): string =>
    `<p style="margin:24px 0 0;font-family:${fonts.sans};font-size:15px;line-height:24px;color:${colors.textBody};">${language === "en" ? "See you soon," : "Tot snel,"}<br><span style="font-weight:600;color:${colors.ink};">Team Sportlab</span></p>`;

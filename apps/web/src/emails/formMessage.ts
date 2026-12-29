import { linkStyle, paragraphStyle } from "./blocks";
import type { EmailFooter } from "./footer";
import { emailShell } from "./layout";
import { colors, fonts } from "./tokens";

const headingStyle = `margin:0 0 16px;font-family:${fonts.sans};font-weight:700;color:${colors.ink};`;

/** Tags the form builder makes from the text in the CMS, with the look they get in an email. */
const TAG_STYLES: Record<string, string> = {
    p: paragraphStyle,
    h1: `${headingStyle}font-size:28px;line-height:34px;`,
    h2: `${headingStyle}font-size:22px;line-height:30px;`,
    h3: `${headingStyle}font-size:18px;line-height:26px;`,
    h4: `${headingStyle}font-size:15px;line-height:24px;`,
    ul: `${paragraphStyle}padding-left:24px;`,
    ol: `${paragraphStyle}padding-left:24px;`,
    table: "margin:0 0 16px;border-collapse:collapse;",
    td: `padding:8px 16px 8px 0;border-top:1px solid ${colors.line};vertical-align:top;font-family:${fonts.sans};font-size:15px;line-height:24px;color:${colors.textBody};`,
    a: linkStyle,
};

const addStyles = (html: string): string =>
    html.replace(
        /<(p|h[1-4]|ul|ol|table|td|a)(?=[\s>])/g,
        (tag, name: string) => `${tag} style="${TAG_STYLES[name]}"`,
    );

/** Puts a message that staff wrote for a website form in the look of our emails. */
export const formMessageEmail = (html: string, footer: EmailFooter): string =>
    emailShell({
        content: addStyles(html),
        reason: "Je ontvangt deze e-mail omdat er een formulier is ingevuld op de website van Sportlab.",
        footer,
    });

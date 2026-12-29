import type { PayloadEmailAdapter, SendEmailOptions } from "payload";

const ENTITIES: Record<string, string> = {
    "&nbsp;": " ",
    "&zwnj;": "",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&#x27;": "'",
    // Last, so "&amp;lt;" becomes "&lt;" and not "<".
    "&amp;": "&",
};

const decode = (text: string) =>
    Object.entries(ENTITIES).reduce(
        (decoded, [entity, character]) => decoded.replaceAll(entity, character),
        text,
    );

/** Repeats until nothing matches, as removing one match can join the text around it into a new one. */
const removeAll = (html: string, pattern: RegExp): string => {
    let current = html;
    let previous: string;

    do {
        previous = current;
        current = current.replace(pattern, "");
    } while (current !== previous);

    return current;
};

const stripTags = (html: string) => removeAll(html, /<[^>]+>/g);

/** The readable text of one of our own emails. Not a converter for HTML from elsewhere. */
export const htmlToPlainText = (html: string): string => {
    const withoutComments = removeAll(html, /<!--[\s\S]*?-->/g);
    const text = removeAll(withoutComments, /<(head|style)\b[\s\S]*?<\/\1>/g)
        .replace(/<div data-skip-in-text[\s\S]*?<\/div>/g, "")
        .replace(/\s+/g, " ")
        .replace(
            /<a\b[^>]*?href="([^"]*)"[^>]*>(.*?)<\/a>/g,
            (_, href: string, content: string) => {
                const label = stripTags(content).trim();

                return label === href ? href : `${label} (${href})`;
            },
        )
        .replace(/(class="sl-label"[^>]*>[^<]*)<\/td>/g, "$1: ")
        .replace(/<li\b[^>]*>/g, "\n- ")
        .replace(/<\/td>\s*<td/g, " <td")
        .replace(/<br\s*\/?>|<\/tr>/g, "\n")
        .replace(/<\/(p|h[1-6]|table|ul|ol)>/g, "\n\n");

    return decode(stripTags(text))
        .split("\n")
        .map((line) => line.replace(/ +/g, " ").trim())
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
};

/** Adds a plain-text version to every email, which spam filters and text-only clients expect. */
export const withPlainText =
    <T>(adapter: PayloadEmailAdapter<T>): PayloadEmailAdapter<T> =>
    ({ payload }) => {
        const initialized = adapter({ payload });

        return {
            ...initialized,
            sendEmail: (message: SendEmailOptions) =>
                initialized.sendEmail(
                    typeof message.html === "string" && !message.text
                        ? { ...message, text: htmlToPlainText(message.html) }
                        : message,
                ),
        };
    };

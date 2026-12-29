import type { Language } from "@/utilities/messages";
import { button, fallbackLink, greeting, note, paragraph } from "./blocks";
import type { EmailFooter } from "./footer";
import { emailLayout } from "./layout";

const copy = {
    nl: {
        subject: "Wachtwoord resetten",
        preview:
            "Via de link in deze e-mail kies je een nieuw wachtwoord. De link is 1 uur geldig.",
        eyebrow: "Account",
        heading: "Kies een nieuw wachtwoord.",
        intro: "je hebt een nieuw wachtwoord aangevraagd. Klik op de knop en kies er een. De link is 1 uur geldig.",
        button: "Kies een nieuw wachtwoord",
        fallback: "Werkt de knop niet? Kopieer deze link in je browser:",
        ignore: "Heb je dit niet aangevraagd? Negeer deze e-mail, dan blijft je wachtwoord hetzelfde.",
        reason: "Je ontvangt deze e-mail omdat iemand een nieuw wachtwoord heeft aangevraagd voor dit Sportlab-account.",
    },
    en: {
        subject: "Reset your password",
        preview:
            "Choose a new password with the link in this email. The link is valid for 1 hour.",
        eyebrow: "Account",
        heading: "Choose a new password.",
        intro: "you asked for a new password. Click the button and choose one. The link is valid for 1 hour.",
        button: "Choose a new password",
        fallback: "Doesn't the button work? Copy this link into your browser:",
        ignore: "Didn't ask for this? Ignore this email and your password stays the same.",
        reason: "You get this email because someone asked for a new password for this Sportlab account.",
    },
} as const;

export const resetPasswordSubject = (language: Language = "nl"): string =>
    copy[language].subject;

export const resetPasswordEmail = ({
    url,
    firstName,
    language,
    footer,
}: {
    url: string;
    firstName?: string | null;
    language: Language;
    footer: EmailFooter;
}): string => {
    const text = copy[language];

    return emailLayout({
        language,
        preview: text.preview,
        eyebrow: text.eyebrow,
        heading: text.heading,
        blocks: [
            paragraph(greeting(language, firstName, text.intro)),
            button(url, text.button),
            fallbackLink(url, text.fallback),
            note(text.ignore),
        ],
        reason: text.reason,
        footer,
    });
};

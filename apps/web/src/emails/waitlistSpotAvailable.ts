import type { Language } from "@/utilities/messages";
import {
    button,
    detailList,
    escapeHtml,
    greeting,
    paragraph,
    strong,
} from "./blocks";
import { emailDateAndTime } from "./dates";
import type { EmailFooter } from "./footer";
import { emailLayout } from "./layout";

const copy = {
    nl: {
        subject: "Er is een plek vrijgekomen",
        preview:
            "De plek is voor jou gereserveerd. Bevestig hem in je account.",
        eyebrow: "Wachtlijst",
        heading: "Er is een plek vrijgekomen.",
        lessonFallback: "de les",
        intro: (title: string) =>
            `er is een plek vrijgekomen voor ${title}. Je stond op de wachtlijst.`,
        reserved:
            "De plek is voor jou gereserveerd. Schrijf je in via de knop hieronder.",
        date: "Datum",
        time: "Tijd",
        button: "Plek bevestigen",
        reason: "Je ontvangt deze e-mail omdat je op de wachtlijst staat voor een les van Sportlab.",
    },
    en: {
        subject: "A spot has opened up",
        preview: "The spot is reserved for you. Confirm it in your account.",
        eyebrow: "Waitlist",
        heading: "A spot has opened up.",
        lessonFallback: "the lesson",
        intro: (title: string) =>
            `a spot has opened up for ${title}. You were on the waitlist.`,
        reserved: "The spot is reserved for you. Enrol with the button below.",
        date: "Date",
        time: "Time",
        button: "Confirm your spot",
        reason: "You get this email because you are on the waitlist for a Sportlab lesson.",
    },
} as const;

export const waitlistSpotAvailableSubject = (
    language: Language = "nl",
): string => copy[language].subject;

export const waitlistSpotAvailableEmail = ({
    name,
    lessonTitle,
    startDate,
    url,
    language,
    footer,
}: {
    name?: string | null;
    lessonTitle?: string | null;
    startDate?: string | null;
    url: string;
    language: Language;
    footer: EmailFooter;
}): string => {
    const text = copy[language];
    const title = strong(escapeHtml(lessonTitle || text.lessonFallback));
    const when = startDate ? emailDateAndTime(startDate, null, language) : null;

    return emailLayout({
        language,
        preview: text.preview,
        eyebrow: text.eyebrow,
        heading: text.heading,
        blocks: [
            paragraph(greeting(language, name, text.intro(title))),
            paragraph(text.reserved),
            ...(when
                ? [
                      detailList([
                          { label: text.date, value: when.date },
                          { label: text.time, value: when.time },
                      ]),
                  ]
                : []),
            button(url, text.button),
        ],
        reason: text.reason,
        footer,
    });
};

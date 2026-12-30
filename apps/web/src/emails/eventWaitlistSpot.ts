import type { Language } from "@/utilities/messages";
import {
    button,
    detailList,
    escapeHtml,
    greeting,
    note,
    paragraph,
    strong,
    textLink,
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
        eventFallback: "het evenement",
        intro: (title: string) =>
            `er is een plek vrijgekomen voor ${title}. Je stond op de wachtlijst.`,
        reserved:
            "De plek is voor jou gereserveerd. Bevestig hem via de knop hieronder.",
        date: "Datum",
        time: "Tijd",
        location: "Locatie",
        button: "Plek bevestigen",
        cancelIntro: "Kun je er niet bij zijn?",
        cancelLink: "Laat je plek gaan",
        reason: "Je ontvangt deze e-mail omdat je op de wachtlijst staat voor een evenement van Sportlab.",
    },
    en: {
        subject: "A spot has opened up",
        preview: "The spot is reserved for you. Confirm it in your account.",
        eyebrow: "Waitlist",
        heading: "A spot has opened up.",
        eventFallback: "the event",
        intro: (title: string) =>
            `a spot has opened up for ${title}. You were on the waitlist.`,
        reserved:
            "The spot is reserved for you. Confirm it with the button below.",
        date: "Date",
        time: "Time",
        location: "Location",
        button: "Confirm your spot",
        cancelIntro: "Can't make it?",
        cancelLink: "Give up your spot",
        reason: "You get this email because you are on the waitlist for a Sportlab event.",
    },
} as const;

export const eventWaitlistSpotSubject = (language: Language = "nl"): string =>
    copy[language].subject;

export const eventWaitlistSpotEmail = ({
    name,
    eventTitle,
    startsAt,
    endsAt,
    location,
    url,
    cancelUrl,
    language,
    footer,
}: {
    name?: string | null;
    eventTitle?: string | null;
    startsAt: string;
    endsAt?: string | null;
    location?: string | null;
    /** Where the member confirms the spot. */
    url: string;
    cancelUrl: string;
    language: Language;
    footer: EmailFooter;
}): string => {
    const text = copy[language];
    const title = strong(escapeHtml(eventTitle || text.eventFallback));
    const { date, time } = emailDateAndTime(startsAt, endsAt, language);

    return emailLayout({
        language,
        preview: text.preview,
        eyebrow: text.eyebrow,
        heading: text.heading,
        blocks: [
            paragraph(greeting(language, name, text.intro(title))),
            paragraph(text.reserved),
            detailList([
                { label: text.date, value: date },
                { label: text.time, value: time },
                ...(location
                    ? [{ label: text.location, value: escapeHtml(location) }]
                    : []),
            ]),
            button(url, text.button),
            note(
                `${text.cancelIntro} ${textLink(cancelUrl, text.cancelLink)}.`,
            ),
        ],
        reason: text.reason,
        footer,
    });
};

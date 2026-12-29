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
        subject: (title: string) => `Je inschrijving voor ${title}`,
        eyebrow: "Evenement",
        heading: "Je bent ingeschreven.",
        intro: (title: string) => `je bent ingeschreven voor ${title}.`,
        date: "Datum",
        time: "Tijd",
        location: "Locatie",
        button: "Bekijk het evenement",
        cancelIntro: "Kun je er niet bij zijn?",
        cancelLink: "Meld je af",
    },
    en: {
        subject: (title: string) => `Your registration for ${title}`,
        eyebrow: "Event",
        heading: "You're registered.",
        intro: (title: string) => `you're registered for ${title}.`,
        date: "Date",
        time: "Time",
        location: "Location",
        button: "View the event",
        cancelIntro: "Can't make it?",
        cancelLink: "Cancel your registration",
    },
} as const;

export const eventEmailReason: Record<Language, string> = {
    nl: "Je ontvangt deze e-mail omdat je bent ingeschreven voor een evenement van Sportlab.",
    en: "You get this email because you are registered for a Sportlab event.",
};

export const eventRegistrationSubject = (
    language: Language,
    eventTitle: string,
): string => copy[language].subject(eventTitle);

export const eventRegistrationEmail = ({
    language,
    firstName,
    eventTitle,
    startsAt,
    endsAt,
    location,
    eventUrl,
    cancelUrl,
    footer,
}: {
    language: Language;
    firstName?: string | null;
    eventTitle: string;
    startsAt: string;
    endsAt?: string | null;
    location?: string | null;
    eventUrl: string;
    cancelUrl: string;
    footer: EmailFooter;
}): string => {
    const text = copy[language];
    const { date, time } = emailDateAndTime(startsAt, endsAt, language);

    return emailLayout({
        language,
        preview: `${date}, ${time}.`,
        eyebrow: text.eyebrow,
        heading: text.heading,
        blocks: [
            paragraph(
                greeting(
                    language,
                    firstName,
                    text.intro(strong(escapeHtml(eventTitle))),
                ),
            ),
            detailList([
                { label: text.date, value: date },
                { label: text.time, value: time },
                ...(location
                    ? [{ label: text.location, value: escapeHtml(location) }]
                    : []),
            ]),
            button(eventUrl, text.button),
            note(
                `${text.cancelIntro} ${textLink(cancelUrl, text.cancelLink)}.`,
            ),
        ],
        reason: eventEmailReason[language],
        footer,
    });
};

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
import { emailDateAndTime, emailDateInSentence } from "./dates";
import { eventEmailReason } from "./eventRegistration";
import type { EmailFooter } from "./footer";
import { emailLayout } from "./layout";

const copy = {
    nl: {
        eyebrow: "Evenement",
        cancelledSubject: (title: string) => `${title} gaat niet door`,
        cancelledPreview: "Je hoeft je niet af te melden.",
        cancelledHeading: "Dit evenement gaat niet door.",
        cancelledIntro: (title: string, date: string) =>
            `${title} op ${date} gaat helaas niet door. Je hoeft je niet af te melden.`,
        cancelledButton: "Bekijk andere evenementen",
        movedSubject: (title: string) => `${title} is verplaatst`,
        movedPreview: (when: string) => `De nieuwe datum: ${when}.`,
        movedHeading: "Dit evenement is verplaatst.",
        movedIntro: (title: string) =>
            `${title} heeft een nieuwe datum. Je inschrijving blijft gewoon staan.`,
        newDate: "Nieuwe datum",
        oldDate: "Eerst gepland op",
        location: "Locatie",
        movedButton: "Bekijk het evenement",
        optOutIntro: "Kun je dan niet?",
        optOutLink: "Meld je af",
    },
    en: {
        eyebrow: "Event",
        cancelledSubject: (title: string) => `${title} is cancelled`,
        cancelledPreview: "You don't need to do anything.",
        cancelledHeading: "This event is cancelled.",
        cancelledIntro: (title: string, date: string) =>
            `unfortunately ${title} on ${date} is cancelled. You don't need to do anything.`,
        cancelledButton: "View other events",
        movedSubject: (title: string) => `${title} has moved`,
        movedPreview: (when: string) => `The new date: ${when}.`,
        movedHeading: "This event has moved.",
        movedIntro: (title: string) =>
            `${title} has a new date. You're still registered.`,
        newDate: "New date",
        oldDate: "First planned on",
        location: "Location",
        movedButton: "View the event",
        optOutIntro: "Can't make it?",
        optOutLink: "Cancel your registration",
    },
} as const;

type EventEmail = { subject: string; html: string };

type EventEmailData = {
    language: Language;
    firstName?: string | null;
    eventTitle: string;
    footer: EmailFooter;
};

export const eventCancelledEmail = ({
    language,
    firstName,
    eventTitle,
    startsAt,
    eventsUrl,
    footer,
}: EventEmailData & { startsAt: string; eventsUrl: string }): EventEmail => {
    const text = copy[language];
    const intro = text.cancelledIntro(
        strong(escapeHtml(eventTitle)),
        emailDateInSentence(startsAt, language),
    );

    return {
        subject: text.cancelledSubject(eventTitle),
        html: emailLayout({
            language,
            preview: text.cancelledPreview,
            eyebrow: text.eyebrow,
            heading: text.cancelledHeading,
            blocks: [
                paragraph(greeting(language, firstName, intro)),
                button(eventsUrl, text.cancelledButton),
            ],
            reason: eventEmailReason[language],
            footer,
        }),
    };
};

export const eventMovedEmail = ({
    language,
    firstName,
    eventTitle,
    startsAt,
    endsAt,
    previousStartsAt,
    location,
    eventUrl,
    cancelUrl,
    footer,
}: EventEmailData & {
    startsAt: string;
    endsAt?: string | null;
    previousStartsAt: string;
    location: string | null;
    eventUrl: string;
    cancelUrl: string;
}): EventEmail => {
    const text = copy[language];
    const current = emailDateAndTime(startsAt, endsAt, language);
    const previous = emailDateAndTime(previousStartsAt, null, language);
    const when = `${current.date}, ${current.time}`;

    return {
        subject: text.movedSubject(eventTitle),
        html: emailLayout({
            language,
            preview: text.movedPreview(when),
            eyebrow: text.eyebrow,
            heading: text.movedHeading,
            blocks: [
                paragraph(
                    greeting(
                        language,
                        firstName,
                        text.movedIntro(strong(escapeHtml(eventTitle))),
                    ),
                ),
                detailList([
                    { label: text.newDate, value: when },
                    {
                        label: text.oldDate,
                        value: `${previous.date}, ${previous.time}`,
                    },
                    ...(location
                        ? [
                              {
                                  label: text.location,
                                  value: escapeHtml(location),
                              },
                          ]
                        : []),
                ]),
                button(eventUrl, text.movedButton),
                note(
                    `${text.optOutIntro} ${textLink(cancelUrl, text.optOutLink)}.`,
                ),
            ],
            reason: eventEmailReason[language],
            footer,
        }),
    };
};

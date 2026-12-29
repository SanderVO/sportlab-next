import type { Language } from "@/utilities/messages";
import { formatEventWhen } from "./eventRegistration";
import { emailLayout, escapeHtml } from "./layout";

const greeting = {
    nl: (name?: string | null) => (name ? `Hoi ${escapeHtml(name)},` : "Hoi,"),
    en: (name?: string | null) => (name ? `Hi ${escapeHtml(name)},` : "Hi,"),
} as const;

const copy = {
    nl: {
        cancelledSubject: (title: string) => `${title} gaat niet door`,
        cancelledHeading: "Dit evenement gaat niet door",
        cancelledIntro: (title: string, when: string) =>
            `<strong>${title}</strong> op ${when} gaat helaas niet door. Je hoeft je niet af te melden.`,
        cancelledButton: "Bekijk andere evenementen",
        movedSubject: (title: string) => `${title} is verplaatst`,
        movedHeading: "Dit evenement is verplaatst",
        movedIntro: (title: string) =>
            `<strong>${title}</strong> heeft een nieuwe datum. Je inschrijving blijft gewoon staan.`,
        newDate: "Nieuwe datum",
        oldDate: "Eerst gepland op",
        location: "Locatie",
        movedButton: "Bekijk het evenement",
        optOutIntro: "Kun je dan niet? Meld je dan af via deze link:",
        optOutLink: "Afmelden",
    },
    en: {
        cancelledSubject: (title: string) => `${title} is cancelled`,
        cancelledHeading: "This event is cancelled",
        cancelledIntro: (title: string, when: string) =>
            `Unfortunately <strong>${title}</strong> on ${when} is cancelled. You don't need to do anything.`,
        cancelledButton: "View other events",
        movedSubject: (title: string) => `${title} has moved`,
        movedHeading: "This event has moved",
        movedIntro: (title: string) =>
            `<strong>${title}</strong> has a new date. You're still registered.`,
        newDate: "New date",
        oldDate: "First planned on",
        location: "Location",
        movedButton: "View the event",
        optOutIntro: "Can't make it? Cancel your registration with this link:",
        optOutLink: "Cancel registration",
    },
} as const;

const button = (url: string, label: string) =>
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
                  <tr>
                    <td style="background-color:#e8842b;border-radius:24px;">
                      <a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 32px;color:#14110d;font-weight:700;text-decoration:none;">${label}</a>
                    </td>
                  </tr>
                </table>`;

type EventEmail = { subject: string; html: string };

export const eventCancelledEmail = ({
    language,
    firstName,
    eventTitle,
    startsAt,
    eventsUrl,
}: {
    language: Language;
    firstName?: string | null;
    eventTitle: string;
    startsAt: string;
    eventsUrl: string;
}): EventEmail => {
    const text = copy[language];
    const when = escapeHtml(formatEventWhen(startsAt, null, language));

    return {
        subject: text.cancelledSubject(eventTitle),
        html: emailLayout(`<h1 style="margin:0 0 16px;font-size:24px;color:#14110d;">${text.cancelledHeading}</h1>
                <p style="margin:0 0 16px;">${greeting[language](firstName)}</p>
                <p style="margin:0 0 16px;">${text.cancelledIntro(escapeHtml(eventTitle), when)}</p>
                ${button(eventsUrl, text.cancelledButton)}`),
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
}: {
    language: Language;
    firstName?: string | null;
    eventTitle: string;
    startsAt: string;
    endsAt?: string | null;
    previousStartsAt: string;
    location: string | null;
    eventUrl: string;
    cancelUrl: string;
}): EventEmail => {
    const text = copy[language];
    const when = escapeHtml(formatEventWhen(startsAt, endsAt, language));
    const before = escapeHtml(
        formatEventWhen(previousStartsAt, null, language),
    );

    return {
        subject: text.movedSubject(eventTitle),
        html: emailLayout(`<h1 style="margin:0 0 16px;font-size:24px;color:#14110d;">${text.movedHeading}</h1>
                <p style="margin:0 0 16px;">${greeting[language](firstName)}</p>
                <p style="margin:0 0 16px;">${text.movedIntro(escapeHtml(eventTitle))}</p>
                <p style="margin:0 0 8px;"><strong>${text.newDate}:</strong> ${when}</p>
                <p style="margin:0 0 8px;"><strong>${text.oldDate}:</strong> ${before}</p>
                ${location ? `<p style="margin:0 0 8px;"><strong>${text.location}:</strong> ${escapeHtml(location)}</p>` : ""}
                ${button(eventUrl, text.movedButton)}
                <p style="margin:0 0 8px;font-size:14px;color:#46555f;">${text.optOutIntro}</p>
                <p style="margin:0 0 16px;font-size:14px;"><a href="${escapeHtml(cancelUrl)}" style="color:#14110d;text-decoration:underline;">${text.optOutLink}</a></p>`),
    };
};

import type { Language } from "@/utilities/messages";
import { LOCALES, TIME_ZONE } from "@sportlab/i18n";
import { emailLayout, escapeHtml } from "./layout";

const copy = {
    nl: {
        subject: (title: string) => `Je inschrijving voor ${title}`,
        heading: "Je bent ingeschreven",
        intro: (name: string | null | undefined, title: string) =>
            `${name ? `Hoi ${escapeHtml(name)}, je` : "Je"} bent ingeschreven voor <strong>${title}</strong>.`,
        when: "Wanneer",
        location: "Locatie",
        button: "Bekijk het evenement",
        cancelIntro: "Kun je er niet bij zijn? Meld je dan af via deze link:",
        cancelLink: "Afmelden",
    },
    en: {
        subject: (title: string) => `Your registration for ${title}`,
        heading: "You're registered",
        intro: (name: string | null | undefined, title: string) =>
            `${name ? `Hi ${escapeHtml(name)}, you` : "You"} are registered for <strong>${title}</strong>.`,
        when: "When",
        location: "Location",
        button: "View the event",
        cancelIntro: "Can't make it? Cancel your registration with this link:",
        cancelLink: "Cancel registration",
    },
} as const;

const dayKey = (value: Date): string =>
    new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        timeZone: TIME_ZONE,
    }).format(value);

export const formatEventWhen = (
    startsAt: string | Date,
    endsAt: string | Date | null | undefined,
    language: Language,
): string => {
    const start = new Date(startsAt);
    const startText = new Intl.DateTimeFormat(LOCALES[language], {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: TIME_ZONE,
    }).format(start);

    if (!endsAt) return startText;

    const end = new Date(endsAt);

    if (Number.isNaN(end.getTime()) || dayKey(start) !== dayKey(end)) {
        return startText;
    }

    const endTime = new Intl.DateTimeFormat(LOCALES[language], {
        timeStyle: "short",
        timeZone: TIME_ZONE,
    }).format(end);

    return `${startText} – ${endTime}`;
};

export const eventRegistrationSubject = (
    language: Language,
    eventTitle: string,
): string => copy[language].subject(eventTitle);

export const eventRegistrationEmail = ({
    language = "nl",
    firstName,
    eventTitle,
    startsAt,
    endsAt,
    location,
    eventUrl,
    cancelUrl,
}: {
    language?: Language;
    firstName?: string | null;
    eventTitle: string;
    startsAt: string | Date;
    endsAt?: string | Date | null;
    location?: string | null;
    eventUrl: string;
    cancelUrl: string;
}): string => {
    const text = copy[language];
    const title = escapeHtml(eventTitle);
    const safeEventUrl = escapeHtml(eventUrl);
    const safeCancelUrl = escapeHtml(cancelUrl);
    const when = escapeHtml(formatEventWhen(startsAt, endsAt, language));
    const where = location ? escapeHtml(location) : null;

    return emailLayout(`<h1 style="margin:0 0 16px;font-size:24px;color:#14110d;">${text.heading}</h1>
                <p style="margin:0 0 16px;">${text.intro(firstName, title)}</p>
                <p style="margin:0 0 8px;"><strong>${text.when}:</strong> ${when}</p>
                ${where ? `<p style="margin:0 0 8px;"><strong>${text.location}:</strong> ${where}</p>` : ""}
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
                  <tr>
                    <td style="background-color:#e8842b;border-radius:24px;">
                      <a href="${safeEventUrl}" style="display:inline-block;padding:14px 32px;color:#14110d;font-weight:700;text-decoration:none;">${text.button}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px;font-size:14px;color:#46555f;">${text.cancelIntro}</p>
                <p style="margin:0 0 16px;font-size:14px;"><a href="${safeCancelUrl}" style="color:#14110d;text-decoration:underline;">${text.cancelLink}</a></p>`);
};

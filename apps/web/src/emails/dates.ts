import type { Language } from "@/utilities/messages";
import { LOCALES, TIME_ZONE } from "@sportlab/i18n";

type DateValue = string | Date;

const formatDate = (value: DateValue, language: Language) =>
    new Intl.DateTimeFormat(LOCALES[language], {
        dateStyle: "full",
        timeZone: TIME_ZONE,
    }).format(new Date(value));

const formatTime = (value: DateValue, language: Language) =>
    new Intl.DateTimeFormat(LOCALES[language], {
        timeStyle: "short",
        timeZone: TIME_ZONE,
    }).format(new Date(value));

const capitalize = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1);

/** "zaterdag 13 maart 2027", for in a sentence. */
export const emailDateInSentence = formatDate;

/** The date and time as facts: "Zaterdag 13 maart 2027" and "09:00 – 12:30". */
export const emailDateAndTime = (
    startsAt: DateValue,
    endsAt: DateValue | null | undefined,
    language: Language,
): { date: string; time: string } => {
    const startDate = formatDate(startsAt, language);
    const startTime = formatTime(startsAt, language);

    if (!endsAt) return { date: capitalize(startDate), time: startTime };

    const endDate = formatDate(endsAt, language);

    return {
        date: capitalize(
            startDate === endDate ? startDate : `${startDate} – ${endDate}`,
        ),
        time: `${startTime} – ${formatTime(endsAt, language)}`,
    };
};

import type { Event } from "@/payload-types";

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("nl-NL", {
        timeZone: "Europe/Amsterdam",
        ...options,
    });

export const eventDayFormat = dateFormat({ day: "2-digit" });
export const eventMonthFormat = dateFormat({ month: "long" });
export const eventWeekdayFormat = dateFormat({ weekday: "short" });
export const eventTimeFormat = dateFormat({
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});
export const eventFullDateFormat = dateFormat({
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
});
export const eventShortDateFormat = dateFormat({
    weekday: "long",
    day: "numeric",
    month: "long",
});
export const eventSignupOpenDateFormat = dateFormat({
    day: "numeric",
    month: "long",
});
export const eventDateKeyFormat = dateFormat({
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

export const eventTypeLabels: Record<Event["eventType"], string> = {
    running: "Hardlopen",
    hyrox: "Hyrox",
    special: "Special",
};

/** The labels of an event that doesn't simply go ahead as planned. */
export const eventStatusLabels: Partial<Record<string, string>> = {
    cancelled: "Geannuleerd",
    rescheduled: "Verplaatst",
};

export const eventDarkGlow =
    "bg-ink bg-[radial-gradient(120%_120%_at_100%_0%,var(--panel-glow)_0%,var(--charcoal)_45%,var(--panel-deep)_100%)]";

export const eventFallbackWordmark =
    "type-wordmark text-2xl leading-none absolute inset-0 flex items-center justify-center text-line-panel";

const capitalize = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1);

export const eventFullDate = (value: string | Date) =>
    capitalize(eventFullDateFormat.format(new Date(value)));

export const eventShortDate = (value: string | Date) =>
    capitalize(eventShortDateFormat.format(new Date(value)));

export const eventShortDateLower = (value: string | Date) =>
    eventShortDateFormat.format(new Date(value));

export const eventTime = (value: string | Date) =>
    eventTimeFormat.format(new Date(value));

export const eventDateKey = (value: string | Date) =>
    eventDateKeyFormat.format(new Date(value));

/** A single date when the event ends the same day, otherwise start and end date. */
export const eventDateRange = (
    startsAt: string | Date,
    endsAt?: string | Date | null,
) => {
    const start = new Date(startsAt);

    if (!endsAt) return eventFullDate(start);

    const end = new Date(endsAt);

    if (eventDateKey(start) === eventDateKey(end)) {
        return eventFullDate(start);
    }

    return `${eventFullDate(start)} – ${eventFullDate(end)}`;
};

/** Start time, or start and end time when the event has an end date. */
export const eventTimeRange = (
    startsAt: string | Date,
    endsAt?: string | Date | null,
) => {
    if (!endsAt) return eventTime(startsAt);

    return `${eventTime(startsAt)} – ${eventTime(endsAt)}`;
};

export const eventSignupOpenLabel = (opensAt: string | Date) =>
    `${eventSignupOpenDateFormat.format(new Date(opensAt))} om ${eventTime(opensAt)}`;

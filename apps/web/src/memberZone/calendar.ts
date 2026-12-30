/**
 * The member-zone calendar: pure functions, always by the Europe/Amsterdam calendar, whatever
 * the server's time zone. A week runs Monday to Sunday with an ISO key ("2026-W45") and seven
 * days with the fixed Dutch URL codes (ma, di, wo, do, vr, za, zo), the same in both languages.
 * The local date math is shared with the credit periods, so both always agree.
 */
import {
    partsInTimeZone,
    zonedMidnight,
    type DateTimeParts,
} from "@/utilities/creditPeriod";

/** The day codes of the Lessen URL (?week=2026-W45&dag=ma), the same in both languages. */
export type DayParam = "ma" | "di" | "wo" | "do" | "vr" | "za" | "zo";

const DAY_PARAMS: readonly DayParam[] = [
    "ma",
    "di",
    "wo",
    "do",
    "vr",
    "za",
    "zo",
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const pad2 = (value: number): string => String(value).padStart(2, "0");

/** The local calendar date of a moment, "2026-11-02". */
export const dayKey = (date: Date): string => {
    const { year, month, day } = partsInTimeZone(date);

    return `${year}-${pad2(month)}-${pad2(day)}`;
};

/** Whether two moments are on the same Amsterdam calendar day. */
/** How many calendar days `to` is after `from`, by the gym's calendar: tomorrow is 1. */
export const daysBetween = (from: Date, to: Date): number => {
    const dayNumber = (date: Date): number => {
        const { year, month, day } = partsInTimeZone(date);

        return Date.UTC(year, month - 1, day) / MS_PER_DAY;
    };

    return dayNumber(to) - dayNumber(from);
};

export const isSameDay = (a: Date, b: Date): boolean => dayKey(a) === dayKey(b);

/** The part of the day a lesson falls in: before noon, before six, evening. */
export const dayPart = (date: Date): "morning" | "afternoon" | "evening" => {
    const { hour } = partsInTimeZone(date);

    if (hour < 12) return "morning";
    if (hour < 18) return "afternoon";

    return "evening";
};

/** One day of a week: its local calendar date and its URL code. */
export type WeekDay = {
    /** The local calendar date, "2026-11-02". */
    key: string;
    /** Local midnight (Europe/Amsterdam) as the matching UTC instant. */
    date: Date;
    dayParam: DayParam;
};

/** One week of the calendar, Monday to Sunday. */
export type Week = {
    /** The ISO week number with the ISO week-year, "2026-W45". */
    key: string;
    /** Local midnight of the Monday. */
    start: Date;
    /** The last instant of the Sunday: 23:59:59.999 local. */
    end: Date;
    /** The seven days, Monday first. */
    days: [WeekDay, WeekDay, WeekDay, WeekDay, WeekDay, WeekDay, WeekDay];
};

/** A calendar date in UTC math, where whole days can be added without hitting a time zone. */
type CalendarDay = { year: number; month: number; day: number };

/** The ISO week number and week-year: the Thursday of a week decides which year it belongs to. */
const isoWeekOfMonday = (
    monday: CalendarDay,
): { weekYear: number; week: number } => {
    const thursday = new Date(
        Date.UTC(monday.year, monday.month - 1, monday.day) + 3 * MS_PER_DAY,
    );
    const weekYear = thursday.getUTCFullYear();
    // 0-based day of the year of that Thursday. Weeks start exactly a week apart, so this
    // divides evenly and every Thursday lands on the first day of its numbered week.
    const dayOfYear = Math.floor(
        (thursday.getTime() - Date.UTC(weekYear, 0, 1)) / MS_PER_DAY,
    );

    return { weekYear, week: Math.floor(dayOfYear / 7) + 1 };
};

const weekOfMonday = (monday: CalendarDay): Week => {
    const { weekYear, week } = isoWeekOfMonday(monday);
    const mondayUtc = Date.UTC(monday.year, monday.month - 1, monday.day);

    const days = DAY_PARAMS.map((dayParam, index) => {
        const day = new Date(mondayUtc + index * MS_PER_DAY);
        const parts: DateTimeParts = {
            year: day.getUTCFullYear(),
            month: day.getUTCMonth() + 1,
            day: day.getUTCDate(),
            hour: 0,
            minute: 0,
            second: 0,
        };

        return {
            key: `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`,
            date: zonedMidnight(parts.year, parts.month, parts.day),
            dayParam,
        };
    }) as Week["days"];

    const nextMonday = new Date(mondayUtc + 7 * MS_PER_DAY);

    return {
        key: `${weekYear}-W${pad2(week)}`,
        start: days[0].date,
        end: new Date(
            zonedMidnight(
                nextMonday.getUTCFullYear(),
                nextMonday.getUTCMonth() + 1,
                nextMonday.getUTCDate(),
            ).getTime() - 1,
        ),
        days,
    };
};

/** The week a moment falls in, by the Amsterdam calendar. */
export const getWeek = (value: Date): Week => {
    const local = partsInTimeZone(value);
    const weekday = new Date(
        Date.UTC(local.year, local.month - 1, local.day),
    ).getUTCDay();
    const monday = new Date(
        Date.UTC(local.year, local.month - 1, local.day) -
            ((weekday + 6) % 7) * MS_PER_DAY,
    );

    return weekOfMonday({
        year: monday.getUTCFullYear(),
        month: monday.getUTCMonth() + 1,
        day: monday.getUTCDate(),
    });
};

const WEEK_PARAM = /^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/;

/**
 * The week of `?week=2026-W45`. Anything else gives the current week: a malformed param, or a
 * week number the year doesn't have (2027 has no W53).
 */
export const parseWeek = (param: string | undefined, now: Date): Week => {
    const current = getWeek(now);
    const value = typeof param === "string" ? param.trim() : "";
    const match = WEEK_PARAM.exec(value);

    if (!match) return current;

    // January 4 is always in ISO week 1, so its Monday opens the year's first week.
    const january4 = Date.UTC(Number(match[1]), 0, 4);
    const january4Weekday = new Date(january4).getUTCDay();
    const firstMonday = january4 - ((january4Weekday + 6) % 7) * MS_PER_DAY;
    const monday = new Date(
        firstMonday + (Number(match[2]) - 1) * 7 * MS_PER_DAY,
    );
    const week = weekOfMonday({
        year: monday.getUTCFullYear(),
        month: monday.getUTCMonth() + 1,
        day: monday.getUTCDate(),
    });

    return week.key === value ? week : current;
};

/** The week `delta` weeks away: `shiftWeek(week, -1)` is the previous week. */
export const shiftWeek = (week: Week, delta: number): Week => {
    const monday = partsInTimeZone(week.start);

    return weekOfMonday({
        year: monday.year,
        month: monday.month,
        // Date.UTC normalizes the overflow, so whole weeks can be added to the day of the month.
        day: monday.day + delta * 7,
    });
};

/** What `pickDay` needs to know of a lesson. */
export type LessonForDayPick = {
    startDate: Date | string;
    endDate?: Date | string | null;
};

const notEnded = (lesson: LessonForDayPick, now: Date): boolean =>
    new Date(lesson.endDate ?? lesson.startDate).getTime() > now.getTime();

/**
 * The day the Lessen page shows: the day the URL asks for; without a valid `dayParam`, today
 * when it is in this week and still has a lesson that hasn't ended; otherwise the next day in
 * the week with such a lesson; otherwise today (Monday in another week).
 */
export const pickDay = ({
    week,
    dayParam,
    lessons,
    now,
}: {
    week: Week;
    dayParam?: string | null;
    /** The lessons of this week; only their dates matter. */
    lessons: readonly LessonForDayPick[];
    now: Date;
}): WeekDay => {
    const askedFor = dayParam
        ? week.days.find((day) => day.dayParam === dayParam)
        : undefined;

    if (askedFor) return askedFor;

    const todayKey = dayKey(now);
    const todayIndex = week.days.findIndex((day) => day.key === todayKey);
    const from = todayIndex >= 0 ? todayIndex : 0;

    for (let index = from; index < week.days.length; index++) {
        const day = week.days[index];
        const hasLesson = lessons.some(
            (lesson) =>
                isSameDay(new Date(lesson.startDate), day.date) &&
                notEnded(lesson, now),
        );

        if (hasLesson) return day;
    }

    // Nothing left in this week: today when it is in it, otherwise the week's Monday.
    return week.days[todayIndex >= 0 ? todayIndex : 0];
};

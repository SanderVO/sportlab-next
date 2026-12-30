import { useFormatter, useTranslations } from "next-intl";

import { dayKey, pickDay, shiftWeek, type Week } from "@/memberZone/calendar";
import type { MemberLesson } from "@/memberZone/lessons";

import { EmptyState } from "../EmptyState";
import { LessonCard } from "./LessonCard";
import { WeekStrip, type WeekStripDay, type WeekStripPanel } from "./WeekStrip";

const capitalize = (text: string): string =>
    text.charAt(0).toUpperCase() + text.slice(1);

const byStart = (a: MemberLesson, b: MemberLesson): number =>
    new Date(a.startDate).getTime() - new Date(b.startDate).getTime();

/** The chosen day's heading and its list of cards, or the empty state. */
function DayPanel({
    heading,
    countLabel,
    lessons,
    emptyTitle,
    emptyText,
}: {
    heading: string;
    countLabel: string;
    lessons: MemberLesson[];
    emptyTitle: string;
    emptyText: string;
}) {
    return (
        <div>
            <div className="flex items-baseline justify-between gap-3 pt-1 pb-3 max-md:pt-1.5 max-md:pb-2.5">
                <h3 className="m-0 min-w-0 type-app-row-title text-text-strong">
                    {heading}
                </h3>
                <p className="m-0 shrink-0 whitespace-nowrap type-app-meta text-text-muted">
                    {countLabel}
                </p>
            </div>
            {lessons.length > 0 ? (
                <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 p-0 max-md:flex max-md:flex-col max-md:gap-3">
                    {lessons.map((lesson) => (
                        <LessonCard key={lesson.id} lesson={lesson} />
                    ))}
                </ul>
            ) : (
                <EmptyState title={emptyTitle}>{emptyText}</EmptyState>
            )}
        </div>
    );
}

/** The Rooster card: WeekStrip and the chosen day's LessonCards. */
export function Schedule({
    week,
    lessons,
    initialDayKey,
    now,
}: {
    week: Week;
    lessons: MemberLesson[];
    /** The day to start on, "2026-11-03" (see pickDay). */
    initialDayKey: string;
    now: Date;
}) {
    const t = useTranslations("lessons");
    const format = useFormatter();
    const todayKey = dayKey(now);

    const byDay = new Map<string, MemberLesson[]>();

    for (const lesson of lessons) {
        const key = dayKey(new Date(lesson.startDate));
        const list = byDay.get(key);

        if (list) list.push(lesson);
        else byDay.set(key, [lesson]);
    }

    const thursday = week.days[3].date;
    const month = capitalize(format.dateTime(thursday, { month: "long" }));
    const monthYear = capitalize(
        format.dateTime(thursday, { month: "long", year: "numeric" }),
    );
    const weekNumber = String(Number(week.key.slice(-2)));

    const days: WeekStripDay[] = [];
    const panels: WeekStripPanel[] = [];

    for (const day of week.days) {
        const dayLessons = [...(byDay.get(day.key) ?? [])].sort(byStart);
        const countable = dayLessons.filter(
            (lesson) => lesson.state.kind !== "cancelled",
        );
        const count = countable.length;
        const mine = countable.filter((lesson) => lesson.hasSpot).length;
        // The member's own lessons get the first (filled) dots.
        const dots = [...countable]
            .sort((a, b) => Number(b.hasSpot) - Number(a.hasSpot))
            .slice(0, 4)
            .map((lesson) => lesson.hasSpot);
        const dateLabel = capitalize(
            format.dateTime(day.date, {
                weekday: "long",
                day: "numeric",
                month: "long",
            }),
        );
        const isToday = day.key === todayKey;
        const countLabel = t("schedule.count", { count });

        days.push({
            key: day.key,
            dayParam: day.dayParam,
            weekday: format.dateTime(day.date, { weekday: "short" }),
            dayNumber: format.dateTime(day.date, { day: "numeric" }),
            ariaLabel: t("schedule.dayLabel", { date: dateLabel, count, mine }),
            countLabel,
            dots,
            isToday,
            isPast: day.key < todayKey,
        });

        panels.push({
            key: day.key,
            content: (
                <DayPanel
                    heading={
                        isToday
                            ? t("schedule.dayToday", { date: dateLabel })
                            : dateLabel
                    }
                    countLabel={countLabel}
                    lessons={dayLessons}
                    emptyTitle={t("schedule.emptyTitle")}
                    emptyText={t("schedule.emptyText")}
                />
            ),
        });
    }

    return (
        <WeekStrip
            weekKey={week.key}
            initialDayKey={initialDayKey}
            defaultDayKey={pickDay({ week, lessons, now }).key}
            todayInWeek={week.days.some((day) => day.key === todayKey)}
            title={t("overview.schedule")}
            periodWeb={t("schedule.monthAndWeek", {
                month: monthYear,
                week: weekNumber,
            })}
            periodPhone={t("schedule.monthAndWeek", {
                month,
                week: weekNumber,
            })}
            previousLabel={t("schedule.previousWeek")}
            nextLabel={t("schedule.nextWeek")}
            todayLabel={t("schedule.today")}
            chooseDayLabel={t("schedule.chooseDay")}
            previousHref={`?week=${shiftWeek(week, -1).key}`}
            nextHref={`?week=${shiftWeek(week, 1).key}`}
            days={days}
            panels={panels}
        />
    );
}

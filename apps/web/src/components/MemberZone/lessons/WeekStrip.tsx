"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";

import type { DayParam } from "@/memberZone/calendar";
import { cn } from "@/utilities/ui";

import { buttonClasses, focusRing, iconButtonClasses } from "../styles";

export type WeekStripDay = {
    key: string;
    dayParam: DayParam;
    weekday: string;
    dayNumber: string;
    ariaLabel: string;
    countLabel: string;
    /** One dot per lesson (max 4): true when the member has a spot. */
    dots: boolean[];
    isToday: boolean;
    isPast: boolean;
};

export type WeekStripPanel = {
    key: string;
    content: React.ReactNode;
};

/**
 * The week header and the seven day buttons, and the chosen day's server-rendered panel.
 * Choosing a day switches without a request and writes `?week=…&dag=…` to the URL; the other
 * panels stay in the DOM with `hidden`.
 */
export function WeekStrip({
    weekKey,
    initialDayKey,
    defaultDayKey,
    todayInWeek,
    title,
    periodWeb,
    periodPhone,
    previousLabel,
    nextLabel,
    todayLabel,
    chooseDayLabel,
    previousHref,
    nextHref,
    days,
    panels,
}: {
    weekKey: string;
    initialDayKey: string;
    defaultDayKey: string;
    todayInWeek: boolean;
    title: string;
    periodWeb: string;
    periodPhone: string;
    previousLabel: string;
    nextLabel: string;
    todayLabel: string;
    chooseDayLabel: string;
    previousHref: string;
    nextHref: string;
    days: WeekStripDay[];
    panels: WeekStripPanel[];
}) {
    // Null until a day is chosen; follows the server's day again after a navigation in this week.
    const [chosenKey, setChosenKey] = useState<string | null>(null);
    const selectedKey = chosenKey ?? initialDayKey;

    const chooseDay = (day: WeekStripDay) => {
        setChosenKey(day.key);
        const url = new URL(window.location.href);

        url.searchParams.set("week", weekKey);
        url.searchParams.set("dag", day.dayParam);
        window.history.replaceState(
            null,
            "",
            `${url.pathname}${url.search}${url.hash}`,
        );
    };

    return (
        <section
            id="rooster"
            aria-label={title}
            className="flex min-w-0 flex-col gap-5 md:rounded-card md:bg-surface-card md:p-space-28 max-md:gap-3.5"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 max-md:flex-nowrap">
                <div className="flex flex-col gap-1 max-md:hidden">
                    <h2 className="m-0 type-app-h2 text-text-strong">
                        {title}
                    </h2>
                    <p className="m-0 type-app-meta text-text-muted">
                        {periodWeb}
                    </p>
                </div>
                <h2 className="m-0 hidden min-w-0 text-balance type-app-h2 text-text-strong max-md:block">
                    {periodPhone}
                </h2>
                <div className="flex flex-none items-center gap-2">
                    <Link
                        href={previousHref}
                        scroll={false}
                        aria-label={previousLabel}
                        className={iconButtonClasses()}
                    >
                        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
                    </Link>
                    <Link
                        href="/dashboard/lessen"
                        scroll={false}
                        onClick={() => {
                            if (todayInWeek) setChosenKey(defaultDayKey);
                        }}
                        className={buttonClasses(
                            "ghost-light",
                            "h-11 max-md:hidden",
                        )}
                    >
                        {todayLabel}
                    </Link>
                    <Link
                        href={nextHref}
                        scroll={false}
                        aria-label={nextLabel}
                        className={iconButtonClasses()}
                    >
                        <ChevronRight
                            size={18}
                            strokeWidth={1.75}
                            aria-hidden
                        />
                    </Link>
                </div>
            </div>

            <div
                role="group"
                aria-label={chooseDayLabel}
                className="grid grid-cols-7 gap-2 max-md:gap-1"
            >
                {days.map((day) => {
                    const selected = day.key === selectedKey;

                    return (
                        <button
                            key={day.key}
                            type="button"
                            aria-pressed={selected}
                            aria-label={day.ariaLabel}
                            onClick={() => chooseDay(day)}
                            className={cn(
                                "box-border flex min-w-0 cursor-pointer flex-col items-start gap-2 rounded-card border px-3 pt-3.5 pb-3 text-left max-md:items-center max-md:gap-1.5 max-md:px-0 max-md:pt-2.5 max-md:pb-2",
                                selected
                                    ? "border-surface-inverse bg-surface-inverse"
                                    : day.isToday
                                      ? "border-text-strong bg-surface-raised"
                                      : "border-line bg-surface-raised",
                                focusRing,
                            )}
                        >
                            <span
                                className={cn(
                                    "type-eyebrow uppercase max-md:type-eyebrow-s",
                                    selected
                                        ? "text-text-on-panel-muted dark-theme:text-line-panel"
                                        : "text-text-muted",
                                )}
                            >
                                {day.weekday}
                            </span>
                            <span
                                className={cn(
                                    "type-app-thumb-date md:type-app-day-number",
                                    selected
                                        ? "text-on-inverse"
                                        : day.isPast
                                          ? "text-text-muted"
                                          : "text-text-strong",
                                )}
                            >
                                {day.dayNumber}
                            </span>
                            <span
                                aria-hidden
                                className="flex min-h-2 items-center gap-1 max-md:min-h-1.5 max-md:gap-0.75"
                            >
                                {day.dots.map((mine, index) => (
                                    <i
                                        key={index}
                                        className={cn(
                                            "box-border size-2 rounded-full border-[1.5px] max-md:size-1.5",
                                            selected
                                                ? mine
                                                    ? "border-sand bg-sand dark-theme:border-ink dark-theme:bg-ink"
                                                    : "border-text-on-panel-muted dark-theme:border-line-panel"
                                                : mine
                                                  ? "border-surface-inverse bg-surface-inverse"
                                                  : "border-control-border",
                                        )}
                                    />
                                ))}
                            </span>
                            <span
                                className={cn(
                                    "type-caption max-md:hidden",
                                    selected
                                        ? "text-text-on-panel-muted dark-theme:text-line-panel"
                                        : "text-text-muted",
                                )}
                            >
                                {day.countLabel}
                            </span>
                        </button>
                    );
                })}
            </div>

            {panels.map((panel) => (
                <div key={panel.key} hidden={panel.key !== selectedKey}>
                    {panel.content}
                </div>
            ))}
        </section>
    );
}

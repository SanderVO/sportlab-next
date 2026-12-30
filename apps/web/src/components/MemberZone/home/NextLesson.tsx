import { Clock } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import React from "react";

import { daysBetween } from "@/memberZone/calendar";
import type {
    NextLessonBlock,
    NextMemberLesson,
} from "@/memberZone/enrollments";
import { CoachAvatar } from "../CoachAvatar";
import { DarkPanel } from "../DarkPanel";
import { CancelBookingButton } from "../lessons/CancelBookingButton";
import { useLessonTexts } from "../lessons/useLessonTexts";
import { StatusTag } from "../StatusTag";
import { buttonClasses } from "../styles";

const TITLE_ID = "next-lesson-title";

const MAX_BLOCKS = 3;

function Eyebrow({ children }: { children: React.ReactNode }) {
    return (
        <p className="m-0 type-eyebrow text-text-on-panel-eyebrow uppercase">
            {children}
        </p>
    );
}

/** Outlined boxes side by side; on phones a list of rows. */
function Block({
    number,
    name,
    meta,
}: {
    number?: string;
    name: string;
    meta?: string;
}) {
    return (
        <li className="flex min-w-0 flex-col gap-1 rounded-card border border-line-panel px-4 py-3.5 max-md:flex-row max-md:items-baseline max-md:justify-between max-md:gap-4 max-md:rounded-none max-md:border-0 max-md:border-t max-md:px-0 max-md:py-2.5 max-md:last:border-b">
            {number && (
                <span className="type-app-tag text-text-on-panel-eyebrow uppercase max-md:hidden">
                    {number}
                </span>
            )}
            <span className="min-w-0 break-words type-app-row-title text-white">
                {name}
            </span>
            {meta && (
                <span className="type-app-meta text-text-on-panel-muted max-md:flex-none">
                    {meta}
                </span>
            )}
        </li>
    );
}

function Blocks({ blocks }: { blocks: NextLessonBlock[] }) {
    const t = useTranslations("home.next");
    const workout = useTranslations("lessons.workout");
    const shown =
        blocks.length > MAX_BLOCKS ? blocks.slice(0, MAX_BLOCKS - 1) : blocks;
    const hiddenCount = blocks.length - shown.length;

    return (
        <ol
            aria-label={workout("title")}
            className="m-0 grid list-none grid-cols-3 gap-2 p-0 max-md:flex max-md:flex-col max-md:gap-0"
        >
            {shown.map((block, index) => {
                const number = workout("block", { number: String(index + 1) });
                const meta = [
                    block.timerMode && workout(`timer.${block.timerMode}`),
                    block.duration &&
                        workout("minutes", { count: String(block.duration) }),
                ]
                    .filter(Boolean)
                    .join(" · ");

                return (
                    <Block
                        key={index}
                        number={block.name ? number : undefined}
                        name={block.name || number}
                        meta={meta}
                    />
                );
            })}
            {hiddenCount > 0 && (
                <Block name={t("moreBlocks", { count: hiddenCount })} />
            )}
        </ol>
    );
}

/** The panel without a booking. */
function NoNextLesson() {
    const t = useTranslations("home.next");

    return (
        <DarkPanel labelledBy={TITLE_ID} className="h-full justify-between">
            <Eyebrow>{t("eyebrow")}</Eyebrow>
            <div className="flex flex-col gap-2.5">
                <h2
                    id={TITLE_ID}
                    className="m-0 type-app-panel-title text-white"
                >
                    {t("emptyTitle")}
                </h2>
                <p className="m-0 type-web-small text-text-on-panel-muted">
                    {t("emptyText")}
                </p>
            </div>
            <Link
                href="/dashboard/lessen#rooster"
                className={buttonClasses("sand", "self-start")}
            >
                {t("viewLessons")}
            </Link>
        </DarkPanel>
    );
}

function PlannedLesson({
    lesson,
    now,
}: {
    lesson: NextMemberLesson;
    now: Date;
}) {
    const t = useTranslations("home.next");
    const booking = useTranslations("lessons.booking");
    const format = useFormatter();
    const texts = useLessonTexts(lesson);
    const start = new Date(lesson.startDate);
    const daysAway = daysBetween(now, start);
    const date = format.dateTime(start, {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    // The date is in the panel too, so further away the weekday alone would only confuse.
    const day =
        daysAway === 0
            ? t("today")
            : daysAway === 1
              ? t("tomorrow")
              : daysAway < 7
                ? format.dateTime(start, { weekday: "long" })
                : null;
    const minutes = lesson.endDate
        ? Math.round(
              (new Date(lesson.endDate).getTime() - start.getTime()) / 60_000,
          )
        : null;
    const coach = lesson.coaches[0];
    const hasWorkout = lesson.workoutBlocks.length > 0;

    return (
        <DarkPanel labelledBy={TITLE_ID} className="h-full">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Eyebrow>
                    {day ? t("eyebrowDay", { day }) : t("eyebrow")}
                </Eyebrow>
                <StatusTag variant="on-dark">{booking("enrolled")}</StatusTag>
            </div>
            <div className="flex flex-wrap items-end gap-x-7 gap-y-3 max-md:gap-4">
                <p className="m-0 type-app-time text-white">{texts.start}</p>
                <div className="flex flex-col gap-1 pb-1">
                    <p className="m-0 type-app-row-title text-white first-letter:uppercase">
                        {date}
                    </p>
                    {texts.end && minutes !== null && (
                        <p className="m-0 flex items-center gap-1.5 type-web-small text-text-on-panel-muted">
                            <Clock size={16} strokeWidth={1.75} aria-hidden />
                            {t("until", { time: texts.end, count: minutes })}
                        </p>
                    )}
                </div>
            </div>
            <div className="flex flex-col gap-2.5">
                <h2
                    id={TITLE_ID}
                    className="m-0 break-words type-app-panel-title text-white"
                >
                    {lesson.title}
                </h2>
                <p className="m-0 flex items-center gap-2.5 type-web-small text-text-on-panel-muted">
                    {coach && (
                        <CoachAvatar
                            image={coach.avatar}
                            initial={coach.firstName.charAt(0).toUpperCase()}
                        />
                    )}
                    {texts.coaches
                        ? t("coachLine", {
                              type: texts.type,
                              names: texts.coaches,
                          })
                        : texts.type}
                </p>
            </div>
            {hasWorkout && <Blocks blocks={lesson.workoutBlocks} />}
            <div className="mt-auto flex flex-wrap gap-3">
                <Link
                    href={`/dashboard/lessen/${lesson.id}${hasWorkout ? "#workout" : ""}`}
                    className={buttonClasses(
                        "sand",
                        "max-md:h-12 max-md:flex-1 max-md:px-4",
                    )}
                >
                    {hasWorkout ? t("viewWorkout") : t("viewLesson")}
                </Link>
                {lesson.state.kind === "enrolled" && lesson.state.canCancel && (
                    <div className="max-md:flex-1">
                        <CancelBookingButton
                            lessonId={lesson.id}
                            title={lesson.title}
                            startDate={lesson.startDate}
                            creditType={lesson.credit ? texts.creditType : null}
                            variant="ghost-dark"
                            className="max-md:h-12 max-md:px-4"
                        />
                    </div>
                )}
            </div>
        </DarkPanel>
    );
}

/** NextLesson: the dark "Volgende les" panel, also when nothing is planned. */
export function NextLesson({
    lesson,
    now,
}: {
    lesson: NextMemberLesson | null;
    now: Date;
}) {
    return lesson ? (
        <PlannedLesson lesson={lesson} now={now} />
    ) : (
        <NoNextLesson />
    );
}

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import type {
    MemberProgram,
    MemberProgramProgress,
} from "@/memberZone/programs";
import { FactList } from "../FactList";
import { MediaFrame } from "../MediaFrame";
import { SegmentBar } from "../SegmentBar";
import { StatusTag } from "../StatusTag";
import { buttonClasses, linkClasses } from "../styles";

/** ProgramCard, active: the member's own program with the week, the lessons and the final event. */
export function ActiveProgramCard({
    program,
    week,
    href,
}: {
    program: MemberProgramProgress;
    week: number;
    href: string;
}) {
    const t = useTranslations("programs");
    const format = useFormatter();
    const { finalEvent, lessons, weeks } = program;

    return (
        <section
            aria-labelledby="my-program-title"
            className="flex h-full flex-col gap-4.5 rounded-card bg-surface-card p-space-28 max-md:gap-3.5 max-md:p-space-22"
        >
            <div className="flex flex-col gap-2">
                <p className="m-0 type-eyebrow text-text-eyebrow uppercase">
                    {t("yours")}
                </p>
                <h2
                    id="my-program-title"
                    className="m-0 break-words type-app-h2-l text-text-strong"
                >
                    {program.title}
                </h2>
                <p className="m-0 type-app-meta text-text-muted">
                    {format.dateTimeRange(
                        new Date(program.startDate),
                        new Date(program.endDate),
                        { day: "numeric", month: "long" },
                    )}
                </p>
            </div>
            <div className="flex flex-col gap-3">
                <p className="m-0 flex items-baseline gap-2.5">
                    <span className="type-app-big-number text-text-strong">
                        {String(week).padStart(2, "0")}
                    </span>
                    <span className="type-promise text-text-body">
                        {t("ofWeeks", { count: weeks })}
                    </span>
                </p>
                <SegmentBar
                    variant="weeks"
                    total={weeks}
                    filled={week}
                    label={t("weekBar", {
                        week: String(week),
                        total: String(weeks),
                    })}
                />
            </div>
            <FactList
                items={[
                    {
                        term: t("lessonsFollowed"),
                        value:
                            lessons.total > 0
                                ? t("followedOf", {
                                      done: String(lessons.followed),
                                      total: String(lessons.total),
                                  })
                                : undefined,
                    },
                    {
                        term: t("finalEvent"),
                        value:
                            finalEvent &&
                            `${finalEvent.title} · ${format.dateTime(
                                new Date(finalEvent.startsAt),
                                { day: "numeric", month: "short" },
                            )}`,
                    },
                ]}
            />
            <Link
                href={href}
                className={linkClasses("mt-auto self-start type-button")}
            >
                {t("viewLink")}
            </Link>
        </section>
    );
}

/** ProgramCard, upcoming: a program that still has to start, with its photo. */
export function UpcomingProgramCard({
    program,
    href,
}: {
    program: MemberProgram;
    href: string;
}) {
    const t = useTranslations("programs");
    const format = useFormatter();

    return (
        <section
            aria-labelledby="upcoming-program-title"
            className="flex h-full flex-col overflow-hidden rounded-card bg-surface-card"
        >
            <MediaFrame
                size="event"
                image={program.image}
                wordmark={false}
                sizes="(max-width: 767px) 100vw, 564px"
                tag={
                    <StatusTag variant="on-photo">
                        {t("tag", { count: program.weeks })}
                    </StatusTag>
                }
            >
                <div className="flex min-w-0 flex-col gap-1">
                    <p className="m-0 type-eyebrow text-sand uppercase">
                        {t("start", {
                            date: format.dateTime(new Date(program.startDate), {
                                day: "numeric",
                                month: "long",
                            }),
                        })}
                    </p>
                    <h2
                        id="upcoming-program-title"
                        className="m-0 break-words type-app-h2-l text-white"
                    >
                        {program.title}
                    </h2>
                </div>
            </MediaFrame>
            <div className="flex flex-1 flex-col gap-3.5 px-5.5 pt-5 pb-5.5 max-md:gap-3 max-md:px-4 max-md:pt-3.5 max-md:pb-4">
                {program.description && (
                    <p className="m-0 line-clamp-3 type-web-small text-text-body">
                        {program.description}
                    </p>
                )}
                <Link
                    href={href}
                    className={buttonClasses("ghost-light", "mt-auto self-end")}
                >
                    {t("view")}
                </Link>
            </div>
        </section>
    );
}

import { Check } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { getWeek, shiftWeek, type Week } from "@/memberZone/calendar";
import type { MemberLesson } from "@/memberZone/lessons";
import { cn } from "@/utilities/ui";
import { EmptyState } from "../EmptyState";
import { LessonThumb } from "../LessonThumb";
import { StatusTag } from "../StatusTag";
import { focusRing } from "../styles";
import { EnrolledList } from "./EnrolledList";
import { useLessonTexts } from "./useLessonTexts";

type EnrolledGroup = {
    key: string;
    week: Week;
    lessons: MemberLesson[];
};

/** How many lessons wide screens show before "Toon alle": the timetable has to stay in view. */
const SHOWN_AT_FIRST = 3;

/** Hidden on wide screens until EnrolledList is expanded; phones show everything. */
const COLLAPSED = "md:group-data-[expanded=false]/enrolled:hidden";

function EnrolledRow({
    lesson,
    extra,
}: {
    lesson: MemberLesson;
    /** Behind "Toon alle" on wide screens. */
    extra: boolean;
}) {
    const t = useTranslations("lessons");
    const format = useFormatter();
    const texts = useLessonTexts(lesson);
    const start = new Date(lesson.startDate);
    const stateKind = lesson.state.kind;
    const cancelled = stateKind === "cancelled";

    let costText: string | null = null;

    if (
        lesson.credit !== null &&
        (stateKind === "waitlisted" || stateKind === "spotOffered")
    ) {
        costText = t("booking.noCreditYet");
    } else if (
        !cancelled &&
        (lesson.credit !== null || lesson.type === "open_gym")
    ) {
        costText = texts.cost;
    }

    const meta = [texts.start, texts.coaches, costText]
        .filter((part): part is string => Boolean(part))
        .join(" · ");

    let tag: {
        variant: "ink" | "line";
        icon?: typeof Check;
        label: string;
    } | null = null;

    if (stateKind === "enrolled") {
        tag = {
            variant: "ink",
            icon: Check,
            label: t("booking.enrolled"),
        };
    } else if (stateKind === "waitlisted") {
        tag = { variant: "line", label: texts.waitlistTag };
    } else if (stateKind === "spotOffered") {
        tag = { variant: "line", label: t("booking.spotOffered") };
    } else if (stateKind === "cancelled") {
        tag = { variant: "line", label: t("booking.cancelled") };
    }

    return (
        <li
            className={cn(
                "relative flex items-center gap-3.5 border-t border-line py-3",
                extra && COLLAPSED,
            )}
        >
            <LessonThumb
                image={lesson.image}
                weekday={format.dateTime(start, { weekday: "short" })}
                day={format.dateTime(start, { day: "numeric" })}
                dim={cancelled}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-px">
                <p className="m-0 type-app-row-title text-text-strong">
                    <Link
                        href={`/dashboard/lessen/${lesson.id}`}
                        className={cn(
                            "break-words rounded-sm after:absolute after:inset-0 after:content-['']",
                            focusRing,
                        )}
                    >
                        {lesson.title}
                    </Link>
                </p>
                <p className="m-0 break-words type-app-meta text-text-muted">
                    {meta}
                </p>
            </div>
            {tag && (
                <StatusTag
                    variant={tag.variant}
                    icon={tag.icon}
                    className="h-7 flex-none gap-1 px-2.5"
                >
                    {tag.label}
                </StatusTag>
            )}
        </li>
    );
}

/** Ingeschreven: the upcoming lessons and waitlists, grouped per week. */
export function EnrolledLessons({
    lessons,
    now,
}: {
    lessons: MemberLesson[];
    now: Date;
}) {
    const t = useTranslations("lessons");
    const currentWeek = getWeek(now);
    const nextWeek = shiftWeek(currentWeek, 1);
    const sorted = [...lessons].sort(
        (a, b) =>
            new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
    const isExtra = (lesson: MemberLesson) =>
        sorted.indexOf(lesson) >= SHOWN_AT_FIRST;
    const groups: EnrolledGroup[] = [];

    for (const lesson of sorted) {
        const week = getWeek(new Date(lesson.startDate));
        const existing = groups.find((group) => group.key === week.key);

        if (existing) existing.lessons.push(lesson);
        else groups.push({ key: week.key, week, lessons: [lesson] });
    }

    const labelOf = (week: Week) => {
        if (week.key === currentWeek.key) return t("enrolled.thisWeek");
        if (week.key === nextWeek.key) return t("enrolled.nextWeek");

        return t("enrolled.week", {
            week: String(Number(week.key.slice(-2))),
        });
    };

    const costsOf = (group: EnrolledGroup) => {
        const counts = { group: 0, pt: 0 };

        for (const lesson of group.lessons) {
            if (
                !lesson.hasSpot ||
                lesson.state.kind === "cancelled" ||
                lesson.credit === null
            ) {
                continue;
            }

            counts[lesson.credit.creditType] += 1;
        }

        const parts: string[] = [];

        if (counts.group > 0) {
            parts.push(t("booking.groupCredits", { count: counts.group }));
        }

        if (counts.pt > 0) {
            parts.push(t("booking.ptCredits", { count: counts.pt }));
        }

        return parts.join(" · ");
    };

    return (
        <section
            aria-labelledby="enrolled-title"
            className="flex min-w-0 flex-col gap-space-16 rounded-card bg-surface-card p-space-28 max-md:gap-2 max-md:rounded-none max-md:bg-transparent max-md:p-0"
        >
            <div className="flex flex-col gap-1">
                <h2
                    id="enrolled-title"
                    className="m-0 type-app-h2 text-text-strong"
                >
                    {t("enrolled.title")}
                </h2>
                <p className="m-0 type-app-meta text-text-muted max-md:hidden">
                    {t("enrolled.intro")}
                </p>
            </div>

            {groups.length === 0 ? (
                <EmptyState title={t("enrolled.emptyTitle")}>
                    {t("enrolled.emptyText")}
                </EmptyState>
            ) : (
                <EnrolledList total={sorted.length} shown={SHOWN_AT_FIRST}>
                    {groups.map((group) => {
                        const costs = costsOf(group);

                        return (
                            <div
                                key={group.key}
                                className={cn(
                                    "flex flex-col",
                                    isExtra(group.lessons[0]) && COLLAPSED,
                                )}
                            >
                                <div className="flex items-baseline justify-between gap-3 pt-3.5 pb-2">
                                    <h3 className="m-0 type-eyebrow text-text-eyebrow uppercase">
                                        {labelOf(group.week)}
                                    </h3>
                                    {costs && (
                                        <p className="m-0 text-right type-small text-text-muted">
                                            {costs}
                                        </p>
                                    )}
                                </div>
                                <ul className="m-0 flex list-none flex-col p-0">
                                    {group.lessons.map((lesson) => (
                                        <EnrolledRow
                                            key={lesson.id}
                                            lesson={lesson}
                                            extra={isExtra(lesson)}
                                        />
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </EnrolledList>
            )}
        </section>
    );
}

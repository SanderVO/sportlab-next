import { Check, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import type { PastEnrollment } from "@/memberZone/enrollments";
import { gymYear } from "@/memberZone/dayMonth";
import { LOGBOOK_PATH } from "@/memberZone/paths";
import { partsInTimeZone } from "@/utilities/creditPeriod";
import { cn } from "@/utilities/ui";
import { EmptyState } from "../EmptyState";
import { LessonThumb } from "../LessonThumb";
import { OlderLink } from "../OlderLink";
import { buttonClasses, focusRing, linkClasses } from "../styles";

type MonthGroup = {
    key: string;
    label: string;
    items: PastEnrollment[];
};

function FollowedRow({ lesson }: { lesson: PastEnrollment }) {
    const t = useTranslations("lessons");
    const format = useFormatter();
    const date = new Date(lesson.startDate);
    const time = format.dateTime(date, { hour: "2-digit", minute: "2-digit" });
    const typeLabel = t(`types.${lesson.type}`);
    const coachNames = lesson.coaches
        .map((coach) => coach.firstName)
        .filter(Boolean)
        .join(", ");
    const meta = [time, typeLabel, coachNames || null]
        .filter((part): part is string => Boolean(part))
        .join(" · ");
    const openGym = lesson.type === "open_gym";
    const cancelledText = openGym
        ? t("followed.cancelled")
        : lesson.outcome === "cancelled"
          ? t("followed.cancelledRefund")
          : t("followed.cancelledLate");
    const statusText =
        lesson.outcome === "followed"
            ? lesson.logged
                ? t("followed.followedLogged", {
                      done: String(lesson.logged.done),
                      total: String(lesson.logged.total),
                  })
                : t("followed.followed")
            : lesson.outcome === "missed"
              ? t("followed.missed")
              : cancelledText;
    const StatusIcon = lesson.outcome === "followed" ? Check : X;
    const statusIconClass =
        lesson.outcome === "followed" ? "text-text-body" : "text-text-muted";
    const dim =
        lesson.outcome === "cancelled" || lesson.outcome === "cancelledLate";

    const { logged } = lesson;
    const showsAction = lesson.outcome === "followed" && logged !== null;
    const allLogged = logged !== null && logged.done >= logged.total;
    const href = `/dashboard/lessen/${lesson.id}#workout`;
    const actionLabel = allLogged
        ? t("followed.viewWorkoutOf", { title: lesson.title })
        : t("followed.completeOf", { title: lesson.title });

    return (
        <li className="flex items-center gap-3.5 border-t border-line py-3.5 md:items-start">
            <LessonThumb
                image={lesson.image}
                weekday={format.dateTime(date, { weekday: "short" })}
                day={format.dateTime(date, { day: "numeric" })}
                dim={dim}
            />
            <div className="flex min-w-0 flex-auto flex-col gap-0.5">
                <p className="m-0 break-words type-app-row-title text-text-strong">
                    {lesson.title}
                </p>
                <p className="m-0 break-words type-app-meta text-text-muted">
                    {meta}
                </p>
                <p className="m-0 flex items-center gap-1.5 type-app-meta text-text-body">
                    <StatusIcon
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden
                        className={cn("flex-none", statusIconClass)}
                    />
                    <span className="min-w-0">{statusText}</span>
                </p>
                {/* Under the text: the column on the right of Lessen is too narrow for a button. */}
                {showsAction && (
                    <Link
                        href={href}
                        aria-label={actionLabel}
                        className={linkClasses(
                            "-mb-2.5 hidden min-h-11 items-center self-start type-button md:inline-flex",
                        )}
                    >
                        {allLogged
                            ? t("followed.viewWorkout")
                            : t("followed.complete")}
                    </Link>
                )}
            </div>
            {showsAction &&
                (allLogged ? (
                    <Link
                        href={href}
                        aria-label={actionLabel}
                        className={cn(
                            "inline-flex size-11 flex-none items-center justify-center text-text-muted md:hidden",
                            focusRing,
                        )}
                    >
                        <ChevronRight
                            size={20}
                            strokeWidth={1.75}
                            aria-hidden
                        />
                    </Link>
                ) : (
                    <Link
                        href={href}
                        aria-label={actionLabel}
                        className={buttonClasses(
                            "ghost-light",
                            "flex-none px-space-16 md:hidden",
                        )}
                    >
                        {t("followed.complete")}
                    </Link>
                ))}
        </li>
    );
}

/** Gevolgde lessen: the history, grouped per month. Made for a narrow column at every width. */
export function FollowedLessons({
    lessons,
    nextPage,
}: {
    lessons: PastEnrollment[];
    /** The `?gevolgd=` page that also shows older lessons, or null when there are none. */
    nextPage: number | null;
}) {
    const t = useTranslations("lessons");
    const format = useFormatter();
    const currentYear = gymYear();
    const sorted = [...lessons].sort(
        (a, b) =>
            new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
    );
    const groups = new Map<string, MonthGroup>();

    for (const lesson of sorted) {
        const date = new Date(lesson.startDate);
        const { year, month } = partsInTimeZone(date);
        const key = `${year}-${String(month).padStart(2, "0")}`;
        let group = groups.get(key);

        if (!group) {
            group = {
                key,
                label:
                    year === currentYear
                        ? format.dateTime(date, { month: "long" })
                        : format.dateTime(date, {
                              month: "long",
                              year: "numeric",
                          }),
                items: [],
            };
            groups.set(key, group);
        }

        group.items.push(lesson);
    }

    const monthGroups = [...groups.values()];

    return (
        <section
            aria-labelledby="followed-title"
            className="flex min-w-0 flex-col gap-2 rounded-card bg-surface-card p-space-28 max-md:rounded-none max-md:bg-transparent max-md:p-0"
        >
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="flex min-w-0 flex-col gap-1">
                    <h2
                        id="followed-title"
                        className="m-0 type-app-h2 text-text-strong"
                    >
                        {t("followed.title")}
                    </h2>
                    <p className="m-0 type-app-meta text-text-muted max-md:hidden">
                        {t("followed.intro")}
                    </p>
                </div>
                <Link
                    href={LOGBOOK_PATH}
                    className={linkClasses(
                        "-mt-2 inline-flex min-h-11 items-center type-button",
                    )}
                >
                    {t("followed.toLogbook")}
                </Link>
            </div>

            {monthGroups.length === 0 ? (
                <EmptyState title={t("followed.emptyTitle")}>
                    {t("followed.emptyText")}
                </EmptyState>
            ) : (
                monthGroups.map((group) => (
                    <div key={group.key} className="flex flex-col">
                        <h3 className="m-0 pt-space-16 pb-space-8 type-eyebrow text-text-eyebrow uppercase">
                            {group.label}
                        </h3>
                        <ul className="m-0 flex list-none flex-col p-0">
                            {group.items.map((lesson) => (
                                <FollowedRow key={lesson.id} lesson={lesson} />
                            ))}
                        </ul>
                    </div>
                ))
            )}

            {nextPage !== null && (
                <div className="border-t border-line pt-5 max-md:border-t-0 max-md:pt-3">
                    <OlderLink param="gevolgd" nextPage={nextPage}>
                        {t("followed.older")}
                    </OlderLink>
                </div>
            )}
        </section>
    );
}

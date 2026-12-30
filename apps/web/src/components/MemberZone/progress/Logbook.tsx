import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import type { PastEnrollment } from "@/memberZone/enrollments";
import { cn } from "@/utilities/ui";
import { Card } from "../Page";
import { buttonClasses, focusRing, linkClasses } from "../styles";

/** One followed lesson, with "Aanvullen" while exercises are missing (`.app-log`). */
function LogbookRow({ lesson }: { lesson: PastEnrollment }) {
    const t = useTranslations("progress");
    const followed = useTranslations("lessons.followed");
    const format = useFormatter();
    const { logged } = lesson;
    const href = `/dashboard/lessen/${lesson.id}`;

    return (
        <li className="flex items-center gap-4 border-t border-line py-4 max-md:gap-3 max-md:py-3.5">
            <div className="flex min-w-0 flex-auto flex-col gap-0.5">
                <p className="m-0 type-app-tag text-text-muted uppercase">
                    {format.dateTime(new Date(lesson.startDate), {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                    })}
                </p>
                <h3 className="m-0 type-app-row-title text-text-strong">
                    <Link
                        href={href}
                        className={cn(
                            "rounded-sm break-words text-text-strong no-underline",
                            focusRing,
                        )}
                    >
                        {lesson.title}
                    </Link>
                </h3>
                <p className="m-0 type-app-meta text-text-muted">
                    {logged
                        ? t("followedLogged", {
                              done: String(logged.done),
                              total: String(logged.total),
                          })
                        : t("followed")}
                </p>
            </div>
            {logged && logged.done < logged.total && (
                <Link
                    href={`${href}#workout`}
                    aria-label={followed("completeOf", { title: lesson.title })}
                    className={buttonClasses("ghost-light", "flex-none")}
                >
                    {followed("complete")}
                </Link>
            )}
        </li>
    );
}

/** The logbook: the lessons the member followed, newest first. */
export function Logbook({ lessons }: { lessons: PastEnrollment[] }) {
    const t = useTranslations("progress");

    return (
        <Card
            id="logbook"
            title={t("logbook")}
            aside={
                <Link
                    href="/dashboard/voortgang"
                    className={linkClasses("type-button")}
                >
                    {t("viewAll")}
                </Link>
            }
        >
            <ul className="m-0 flex list-none flex-col p-0">
                {lessons.map((lesson) => (
                    <LogbookRow key={lesson.id} lesson={lesson} />
                ))}
            </ul>
        </Card>
    );
}

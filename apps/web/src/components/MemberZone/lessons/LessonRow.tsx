import { Clock } from "lucide-react";
import Link from "next/link";
import { useFormatter } from "next-intl";

import type { MemberLesson } from "@/memberZone/lessons";
import { cn } from "@/utilities/ui";
import { focusRing } from "../styles";
import { LessonStateAction } from "./LessonStateAction";
import { useLessonTexts } from "./useLessonTexts";

/**
 * LessonRow: one lesson in a list, as an `<li>`: date, time, title, spots and the booking action.
 * On phones and tablets the time and spots move under the title, so the row never wraps.
 */
export function LessonRow({ lesson }: { lesson: MemberLesson }) {
    const format = useFormatter();
    const texts = useLessonTexts(lesson);
    const start = new Date(lesson.startDate);

    return (
        <li className="relative flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line py-4 max-lg:flex-nowrap max-lg:gap-3.5 max-lg:py-3.5">
            <div className="flex w-14 flex-none flex-col items-start gap-0.5 max-lg:w-10">
                <span className="type-eyebrow text-text-muted uppercase">
                    {format.dateTime(start, { weekday: "short" })}
                </span>
                <span className="type-app-day-number text-text-strong">
                    {format.dateTime(start, { day: "numeric" })}
                </span>
            </div>
            <p className="m-0 flex w-35 flex-none items-center gap-2 type-promise text-text-strong tabular-nums max-lg:hidden">
                <Clock
                    size={16}
                    strokeWidth={1.75}
                    aria-hidden
                    className="text-text-muted"
                />
                {texts.end ? `${texts.start} – ${texts.end}` : texts.start}
            </p>
            <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-0.5 max-lg:flex-auto max-lg:gap-px">
                <h3 className="m-0 type-app-row-title text-text-strong">
                    <Link
                        href={`/dashboard/lessen/${lesson.id}`}
                        className={cn(
                            "rounded-sm break-words text-text-strong no-underline after:absolute after:inset-0 after:content-['']",
                            focusRing,
                        )}
                    >
                        {lesson.title}
                    </Link>
                </h3>
                <p className="m-0 type-app-meta text-text-muted max-lg:hidden">
                    {[texts.type, texts.coaches].filter(Boolean).join(" · ")}
                </p>
                <p className="m-0 flex items-center gap-1.25 type-app-meta text-text-muted lg:hidden">
                    <Clock
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden
                        className="flex-none"
                    />
                    {[texts.start, texts.coaches].filter(Boolean).join(" · ")}
                </p>
                {texts.spots && (
                    <p className="m-0 type-app-meta text-text-body lg:hidden">
                        {texts.spots}
                    </p>
                )}
            </div>
            <p className="m-0 w-47.5 flex-none type-app-meta text-text-body max-lg:hidden">
                {texts.spots}
            </p>
            <div className="flex w-40 flex-none justify-end text-right max-lg:w-auto max-lg:max-w-36 max-lg:[&_button]:px-4 max-md:[&_[data-refusal]]:max-w-30 max-md:[&_[data-refusal]]:leading-4 max-md:[&_[data-refusal]]:whitespace-normal">
                <LessonStateAction lesson={lesson} />
            </div>
        </li>
    );
}

import Link from "next/link";
import { useTranslations } from "next-intl";

import type { MemberLesson } from "@/memberZone/lessons";
import { cn } from "@/utilities/ui";

import { MediaFrame } from "../MediaFrame";
import { StatusTag } from "../StatusTag";
import { focusRing } from "../styles";
import { LessonStateAction } from "./LessonStateAction";
import { useLessonTexts } from "./useLessonTexts";

const showsCost = (lesson: MemberLesson): boolean => {
    switch (lesson.state.kind) {
        case "past":
        case "followed":
        case "missed":
        case "cancelled":
        case "closed":
        case "ownLesson":
            return false;
        default:
            // Coaches book without credits; open gym costs none and says so.
            return lesson.credit !== null || lesson.type === "open_gym";
    }
};

/** LessonCard: one lesson of the chosen day, as an `<li>`. */
export function LessonCard({ lesson }: { lesson: MemberLesson }) {
    const t = useTranslations("lessons");
    const texts = useLessonTexts(lesson);
    const state = lesson.state;

    const meta = [
        texts.coaches ? t("booking.withCoach", { names: texts.coaches }) : null,
        showsCost(lesson)
            ? lesson.credit !== null &&
              (state.kind === "waitlisted" || state.kind === "spotOffered")
                ? t("booking.creditOnConfirm")
                : texts.cost
            : null,
    ].filter((part): part is string => part !== null);

    return (
        <li className="relative flex min-w-0 flex-col overflow-hidden rounded-card border border-line bg-surface-raised">
            <MediaFrame
                size="card"
                image={lesson.image}
                tag={<StatusTag variant="on-photo">{texts.type}</StatusTag>}
            >
                <span className="type-app-card-time text-white">
                    {texts.start}
                </span>
                {texts.end && (
                    <span className="pb-px text-xs leading-4 font-semibold text-sand">
                        {t("booking.until", { time: texts.end })}
                    </span>
                )}
            </MediaFrame>
            <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 max-md:pt-3.5 max-md:pb-4">
                <div className="flex min-w-0 flex-col gap-0.5">
                    <h4 className="m-0 type-app-row-title text-text-strong">
                        <Link
                            href={`/dashboard/lessen/${lesson.id}`}
                            className={cn(
                                "text-text-strong no-underline after:absolute after:inset-0 after:content-['']",
                                focusRing,
                            )}
                        >
                            {lesson.title}
                        </Link>
                    </h4>
                    {meta.length > 0 && (
                        <p className="m-0 type-app-meta text-text-muted">
                            {meta.join(" · ")}
                        </p>
                    )}
                    {texts.spots && (
                        <p className="m-0 type-app-meta text-text-body">
                            {texts.spots}
                        </p>
                    )}
                </div>
                <div className="mt-auto flex min-h-11 items-center">
                    <LessonStateAction lesson={lesson} />
                </div>
            </div>
        </li>
    );
}

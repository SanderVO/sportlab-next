import Link from "next/link";
import { useTranslations } from "next-intl";

import type { MemberLesson } from "@/memberZone/lessons";
import { EmptyState } from "../EmptyState";
import { LessonRow } from "../lessons/LessonRow";
import { Card } from "../Page";
import { buttonClasses, standaloneLinkClasses } from "../styles";

/** The rest of the week is on Lessen. */
const MAX_ROWS = 6;

const byStart = (a: MemberLesson, b: MemberLesson): number =>
    new Date(a.startDate).getTime() - new Date(b.startDate).getTime();

const isOwn = ({ state, hasSpot }: MemberLesson): boolean =>
    hasSpot || state.kind === "waitlisted" || state.kind === "spotOffered";

/**
 * What the list shows of the coming week: the member's own lessons, filled up with the first
 * ones they can book. A cancelled lesson only shows when they had a spot in it.
 */
const lessonsToShow = (lessons: MemberLesson[]): MemberLesson[] => {
    const own = lessons.filter(isOwn);
    const others = lessons.filter(
        (lesson) =>
            !isOwn(lesson) &&
            ["open", "refused", "full", "ownLesson"].includes(
                lesson.state.kind,
            ),
    );

    return [...own.toSorted(byStart), ...others.toSorted(byStart)]
        .slice(0, MAX_ROWS)
        .sort(byStart);
};

/** For a new member: only what still has room. */
const lessonsWithRoom = (lessons: MemberLesson[]): MemberLesson[] =>
    lessons
        .filter(
            ({ state }) => state.kind === "open" || state.kind === "refused",
        )
        .toSorted(byStart)
        .slice(0, MAX_ROWS);

/** "Lessen deze week" on Overzicht: the next 7 days as LessonRows. */
export function WeekLessons({
    lessons,
    isNewMember = false,
}: {
    lessons: MemberLesson[];
    /** The version for a first lesson: lessons with room and a hint, without the orange button. */
    isNewMember?: boolean;
}) {
    const t = useTranslations("home.week");
    const nav = useTranslations("nav");
    const shown = isNewMember
        ? lessonsWithRoom(lessons)
        : lessonsToShow(lessons);

    return (
        <Card
            id="week-lessons"
            title={isNewMember ? t("titleWithRoom") : t("title")}
            aside={
                <Link
                    href="/dashboard/lessen"
                    className={standaloneLinkClasses()}
                >
                    {t("all")}
                </Link>
            }
        >
            {isNewMember && shown.length > 0 && (
                <p className="-mt-3 mb-0 type-app-meta text-text-muted">
                    {t("hint")}
                </p>
            )}
            {shown.length > 0 ? (
                <ul className="m-0 flex list-none flex-col p-0">
                    {shown.map((lesson) => (
                        <LessonRow key={lesson.id} lesson={lesson} />
                    ))}
                </ul>
            ) : (
                <EmptyState title={t("emptyTitle")}>
                    {t("emptyText")}
                </EmptyState>
            )}
            {!isNewMember && (
                <Link
                    href="/dashboard/lessen#rooster"
                    className={buttonClasses("cta", "h-13 md:hidden")}
                >
                    {nav("bookLesson")}
                </Link>
            )}
        </Card>
    );
}

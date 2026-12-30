import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/MemberZone/BackLink";
import { LessonDetailHead } from "@/components/MemberZone/lessons/LessonDetailHead";
import { WorkoutLog } from "@/components/MemberZone/lessons/WorkoutLog";
import { getMemberLesson, getMemberZoneContext } from "@/memberZone/lessons";
import { getMemberWorkout } from "@/memberZone/workout";
import { getMeUser } from "@/utilities/getMeUser";

type Props = { params: Promise<{ id: string }> };

/** The lesson of the URL, or a 404. The reads are cached per request. */
const loadLesson = async (id: string) => {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });

    // A Postgres integer; anything longer would make the query fail.
    if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

    const context = await getMemberZoneContext();
    const lesson = await getMemberLesson(context, user, Number(id));

    if (!lesson) notFound();

    return { context, user, lesson };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lesson } = await loadLesson((await params).id);

    return { title: lesson.title };
}

export default async function LessonPage({ params }: Props) {
    const { context, user, lesson } = await loadLesson((await params).id);
    const [t, workout] = await Promise.all([
        getTranslations("nav"),
        getMemberWorkout(context, user, lesson.id),
    ]);

    return (
        <>
            <BackLink href="/dashboard/lessen">{t("lessons")}</BackLink>
            <LessonDetailHead
                lesson={lesson}
                logged={{ done: workout.done, total: workout.total }}
                now={new Date()}
            />
            <WorkoutLog lessonId={lesson.id} workout={workout} />
        </>
    );
}

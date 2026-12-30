import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";

import { CreditsCard } from "@/components/MemberZone/lessons/CreditsCard";
import { EnrolledLessons } from "@/components/MemberZone/lessons/EnrolledLessons";
import { FollowedLessons } from "@/components/MemberZone/lessons/FollowedLessons";
import { LessonsLayout } from "@/components/MemberZone/lessons/LessonsLayout";
import { Schedule } from "@/components/MemberZone/lessons/Schedule";
import { PageHeading } from "@/components/MemberZone/Page";
import { parseWeek, pickDay } from "@/memberZone/calendar";
import { getCreditOverview } from "@/memberZone/creditOverview";
import {
    getPastEnrollments,
    getUpcomingEnrollments,
} from "@/memberZone/enrollments";
import { getMemberLessons, getMemberZoneContext } from "@/memberZone/lessons";
import { getMeUser } from "@/utilities/getMeUser";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("lessons") };
}

/** `?gevolgd=` can't ask for more than this many pages of 5. */
const MAX_PAST_PAGES = 100;

const single = (value: string | string[] | undefined): string | undefined =>
    Array.isArray(value) ? value[0] : value;

const pastPages = (value: string | undefined): number => {
    const pages = Number(value);

    return Number.isInteger(pages) && pages > 0
        ? Math.min(pages, MAX_PAST_PAGES)
        : 1;
};

export default async function LessenPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    // The layout does not run again when a member moves between pages.
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const params = await searchParams;
    const context = await getMemberZoneContext();
    const now = new Date();
    const week = parseWeek(single(params.week), now);
    const pages = pastPages(single(params.gevolgd));

    const [t, format, lessons, upcoming, credits, past] = await Promise.all([
        getTranslations(),
        getFormatter(),
        getMemberLessons(context, user, { from: week.start, to: week.end }),
        getUpcomingEnrollments(context, user),
        getCreditOverview(context, user),
        Promise.all(
            Array.from({ length: pages }, (_, index) =>
                getPastEnrollments(context, user, { page: index + 1 }),
            ),
        ),
    ]);
    const day = pickDay({
        week,
        dayParam: single(params.dag),
        lessons,
        now,
    });
    const hasOlder = past.at(-1)?.hasMore === true && pages < MAX_PAST_PAGES;

    return (
        <>
            <PageHeading
                eyebrow={t("lessons.overview.week", {
                    week: String(Number(week.key.slice(-2))),
                    range: format.dateTimeRange(week.start, week.end, {
                        day: "numeric",
                        month: "long",
                    }),
                })}
                title={t("nav.lessons")}
            />
            <LessonsLayout
                credits={credits && <CreditsCard overview={credits} />}
                schedule={
                    <Schedule
                        // Another week starts on its own day again.
                        key={week.key}
                        week={week}
                        lessons={lessons}
                        initialDayKey={day.key}
                        now={now}
                    />
                }
                enrolled={<EnrolledLessons lessons={upcoming} now={now} />}
                hasEnrolled={upcoming.length > 0}
                followed={
                    <FollowedLessons
                        lessons={past.flatMap(({ items }) => items)}
                        nextPage={hasOlder ? pages + 1 : null}
                    />
                }
            />
        </>
    );
}

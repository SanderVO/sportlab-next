import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageHeading } from "@/components/MemberZone/Page";
import { FullLogbook } from "@/components/MemberZone/progress/Logbook";
import { Measurements } from "@/components/MemberZone/progress/Measurements";
import { ProgressStats } from "@/components/MemberZone/progress/ProgressStats";
import { dayKey } from "@/memberZone/calendar";
import { getPastEnrollments } from "@/memberZone/enrollments";
import { getMemberZoneContext } from "@/memberZone/lessons";
import {
    getMeasurementOverview,
    getMeasurements,
} from "@/memberZone/measurements";
import { MAX_PAGES, pageOf } from "@/memberZone/pageParam";
import { getMeUser } from "@/utilities/getMeUser";

/** The logbook shows this many more lessons per `?logboek=` page. */
const LOGBOOK_PAGE_SIZE = 5;

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("progress") };
}

export default async function VoortgangPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    // The layout does not run again when a member moves between pages.
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const page = pageOf((await searchParams).logboek);
    const context = await getMemberZoneContext();
    const [t, overview, measurements, logbook] = await Promise.all([
        getTranslations(),
        getMeasurementOverview(context, user),
        getMeasurements(context, user),
        getPastEnrollments(context, user, {
            limit: page * LOGBOOK_PAGE_SIZE,
            followedOnly: true,
        }),
    ]);

    return (
        <>
            <PageHeading title={t("nav.progress")} />
            <div className="grid grid-cols-1 items-start gap-space-24 lg:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-space-24">
                    {overview && (
                        <ProgressStats overview={overview} onProgressPage />
                    )}
                    <Measurements
                        measurements={measurements}
                        today={dayKey(new Date())}
                    />
                </div>
                <div className="min-w-0">
                    <FullLogbook
                        lessons={logbook.items}
                        nextPage={
                            logbook.hasMore && page < MAX_PAGES
                                ? page + 1
                                : null
                        }
                    />
                </div>
            </div>
        </>
    );
}

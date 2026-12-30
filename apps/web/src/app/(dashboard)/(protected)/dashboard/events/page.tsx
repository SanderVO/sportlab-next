import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { EmptyState } from "@/components/MemberZone/EmptyState";
import {
    EventCard,
    eventSwipeRow,
} from "@/components/MemberZone/events/EventCard";
import { PageHeading } from "@/components/MemberZone/Page";
import {
    ActiveProgramCard,
    UpcomingProgramCard,
} from "@/components/MemberZone/programs/ProgramCard";
import { eventsOutsidePrograms, getMemberEvents } from "@/memberZone/events";
import { getMemberZoneContext } from "@/memberZone/lessons";
import { getMyProgram, getUpcomingPrograms } from "@/memberZone/programs";
import { getMeUser } from "@/utilities/getMeUser";
import { cn } from "@/utilities/ui";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("events") };
}

/** Events: the programs first, the member's own one in front, then the events outside them. */
export default async function EventsPage() {
    // The layout does not run again when a member moves between pages.
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const context = await getMemberZoneContext();
    const [t, allEvents, myProgram, upcomingPrograms] = await Promise.all([
        getTranslations(),
        getMemberEvents(context, user),
        getMyProgram(context, user),
        getUpcomingPrograms(context),
    ]);
    const events = eventsOutsidePrograms(
        allEvents,
        myProgram?.finalEvent?.id ?? null,
    );
    // The member's own program can still have to start too.
    const programs = upcomingPrograms.filter(({ id }) => id !== myProgram?.id);

    return (
        <>
            <PageHeading title={t("nav.events")} />
            {(myProgram || programs.length > 0) && (
                <section
                    aria-labelledby="programs-title"
                    className="flex flex-col gap-4"
                >
                    <h2
                        id="programs-title"
                        className="m-0 type-app-h2 text-text-strong"
                    >
                        {t("programs.title")}
                    </h2>
                    <div className="grid gap-space-24 lg:grid-cols-2 lg:[&>:only-child]:col-span-2">
                        {myProgram &&
                            (myProgram.week !== null ? (
                                <ActiveProgramCard
                                    program={myProgram}
                                    week={myProgram.week}
                                    headingLevel="h3"
                                />
                            ) : (
                                <UpcomingProgramCard
                                    program={myProgram}
                                    headingLevel="h3"
                                />
                            ))}
                        {programs.map((program) => (
                            <UpcomingProgramCard
                                key={program.id}
                                program={program}
                                headingLevel="h3"
                            />
                        ))}
                    </div>
                </section>
            )}
            <section
                aria-labelledby="events-title"
                className="flex flex-col gap-4"
            >
                <h2
                    id="events-title"
                    className="m-0 type-app-h2 text-text-strong"
                >
                    {t("events.upcoming")}
                </h2>
                {events.length > 0 ? (
                    <ul
                        className={cn(
                            "m-0 flex list-none gap-space-24 p-0 md:grid md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))]",
                            eventSwipeRow,
                        )}
                    >
                        {events.map((event) => (
                            <EventCard key={event.id} event={event} />
                        ))}
                    </ul>
                ) : (
                    <EmptyState title={t("events.emptyTitle")}>
                        {t("events.emptyText")}
                    </EmptyState>
                )}
            </section>
        </>
    );
}

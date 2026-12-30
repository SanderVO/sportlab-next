import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";

import { EventsRow } from "@/components/MemberZone/home/EventsRow";
import {
    FirstLessonHero,
    FirstSteps,
} from "@/components/MemberZone/home/FirstLesson";
import { NextLesson } from "@/components/MemberZone/home/NextLesson";
import {
    soonestOffer,
    WaitlistNotice,
} from "@/components/MemberZone/home/WaitlistNotice";
import { WeekLessons } from "@/components/MemberZone/home/WeekLessons";
import { PageHeading } from "@/components/MemberZone/Page";
import {
    ActiveProgramCard,
    UpcomingProgramCard,
} from "@/components/MemberZone/programs/ProgramCard";
import { Logbook } from "@/components/MemberZone/progress/Logbook";
import { ProgressStats } from "@/components/MemberZone/progress/ProgressStats";
import { Row, RowHalf, RowSide, RowWide } from "@/components/MemberZone/Row";
import { dayPart } from "@/memberZone/calendar";
import {
    getNextLesson,
    getPastEnrollments,
    getUpcomingEnrollments,
    isNewMember,
} from "@/memberZone/enrollments";
import { getMemberEvents } from "@/memberZone/events";
import {
    getMemberLessons,
    getMemberZoneContext,
    type MemberZoneContext,
} from "@/memberZone/lessons";
import { getMeasurementOverview } from "@/memberZone/measurements";
import { getMyProgram, getNextProgram } from "@/memberZone/programs";
import type { User } from "@/payload-types";
import { getMeUser } from "@/utilities/getMeUser";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("home") };
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** How many lessons the logbook shows here; the rest is on Voortgang. */
const LOGBOOK_LENGTH = 3;

/** The programs have no page of their own yet: that comes with the Events section. */
const PROGRAM_URL = "/dashboard/events";

type HomeProps = { context: MemberZoneContext; user: User; now: Date };

const lessonsThisWeek = ({ context, user, now }: HomeProps) =>
    getMemberLessons(context, user, {
        from: now,
        to: new Date(now.getTime() + WEEK_MS),
    });

/** MemberHomeNew: the first steps instead of empty blocks. */
async function NewMemberHome(props: HomeProps) {
    const [lessons, program] = await Promise.all([
        lessonsThisWeek(props),
        getNextProgram(props.context),
    ]);

    return (
        <>
            <Row>
                <RowWide>
                    <FirstLessonHero />
                </RowWide>
                <RowSide>
                    <FirstSteps />
                </RowSide>
            </Row>
            <WeekLessons lessons={lessons} isNewMember />
            <Row>
                {program && (
                    <RowHalf>
                        <UpcomingProgramCard
                            program={program}
                            href={PROGRAM_URL}
                        />
                    </RowHalf>
                )}
                <RowHalf>
                    <ProgressStats overview={null} />
                </RowHalf>
            </Row>
        </>
    );
}

/** MemberHome: the blocks without data are left out, except Voortgang. */
async function MemberHome(props: HomeProps) {
    const { context, user, now } = props;
    const [upcoming, events, next, program, lessons, measurements, logbook] =
        await Promise.all([
            getUpcomingEnrollments(context, user),
            getMemberEvents(context, user),
            getNextLesson(context, user),
            getMyProgram(context, user),
            lessonsThisWeek(props),
            getMeasurementOverview(context, user),
            getPastEnrollments(context, user, {
                limit: LOGBOOK_LENGTH,
                followedOnly: true,
            }),
        ]);
    const offer = soonestOffer(upcoming, events);

    return (
        <>
            {offer && <WaitlistNotice offer={offer} />}
            <Row>
                <RowWide>
                    <NextLesson lesson={next} now={now} />
                </RowWide>
                {program && (
                    <RowSide>
                        {program.week !== null ? (
                            <ActiveProgramCard
                                program={program}
                                week={program.week}
                                href={PROGRAM_URL}
                            />
                        ) : (
                            <UpcomingProgramCard
                                program={program}
                                href={PROGRAM_URL}
                            />
                        )}
                    </RowSide>
                )}
            </Row>
            <WeekLessons lessons={lessons} />
            <EventsRow events={events} />
            <Row>
                <RowHalf>
                    <ProgressStats overview={measurements} />
                </RowHalf>
                {logbook.items.length > 0 && (
                    <RowHalf>
                        <Logbook lessons={logbook.items} />
                    </RowHalf>
                )}
            </Row>
        </>
    );
}

export default async function DashboardPage() {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const context = await getMemberZoneContext();
    const now = new Date();
    const [t, format, isNew] = await Promise.all([
        getTranslations("home"),
        getFormatter(),
        isNewMember(context, user),
    ]);
    const name = user.firstName?.trim();
    const daypart = dayPart(now);
    const greeting = name
        ? t("greeting", { daypart, name })
        : t("greetingWithoutName", { daypart });
    const welcome = name ? t("welcome", { name }) : t("welcomeWithoutName");
    const props = { context, user, now };

    return (
        <>
            <PageHeading
                eyebrow={format.dateTime(now, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                })}
                title={isNew ? welcome : greeting}
            />
            {isNew ? <NewMemberHome {...props} /> : <MemberHome {...props} />}
        </>
    );
}

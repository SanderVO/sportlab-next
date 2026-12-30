import { useFormatter, useTranslations } from "next-intl";

import type { MemberEvent } from "@/memberZone/events";
import type { MemberLesson } from "@/memberZone/lessons";
import { EventActionButton } from "../events/EventActionButton";
import { LessonActionButton } from "../lessons/LessonActionButton";
import { useLessonTexts } from "../lessons/useLessonTexts";
import { SandNotice } from "../SandNotice";
import { buttonClasses } from "../styles";

/** A spot that is being held for the member. */
export type SpotOffer =
    | { kind: "lesson"; lesson: MemberLesson }
    | { kind: "event"; event: MemberEvent };

/** The soonest spot on offer, of lessons and events together, or null. */
export const soonestOffer = (
    lessons: MemberLesson[],
    events: MemberEvent[],
): SpotOffer | null => {
    const startOf = (offer: SpotOffer): number =>
        new Date(
            offer.kind === "lesson"
                ? offer.lesson.startDate
                : offer.event.startsAt,
        ).getTime();
    const offers: SpotOffer[] = [
        ...lessons
            .filter(({ state }) => state.kind === "spotOffered")
            .map((lesson) => ({ kind: "lesson" as const, lesson })),
        ...events
            .filter(({ state }) => state.kind === "spotOffered")
            .map((event) => ({ kind: "event" as const, event })),
    ];

    return offers.sort((a, b) => startOf(a) - startOf(b))[0] ?? null;
};

const buttonLayout = "max-md:flex-1";

/** "Zaterdag 24 oktober" and "09:00". */
const useMoment = (startDate: string) => {
    const format = useFormatter();
    const start = new Date(startDate);
    const date = format.dateTime(start, {
        weekday: "long",
        day: "numeric",
        month: "long",
    });

    return {
        date: date.charAt(0).toUpperCase() + date.slice(1),
        time: format.dateTime(start, { hour: "2-digit", minute: "2-digit" }),
    };
};

function LessonOffer({ lesson }: { lesson: MemberLesson }) {
    const t = useTranslations("home.waitlist");
    const booking = useTranslations("lessons.booking");
    const texts = useLessonTexts(lesson);
    const moment = useMoment(lesson.startDate);
    const refusal =
        lesson.state.kind === "spotOffered" ? lesson.state.refusal : null;
    const when = texts.coaches
        ? t("whenWithCoach", { ...moment, names: texts.coaches })
        : t("when", moment);

    return (
        <SandNotice
            eyebrow={t("eyebrow")}
            title={t("title", { title: lesson.title })}
            actions={
                <>
                    {refusal ? (
                        <button
                            type="button"
                            disabled
                            className={buttonClasses("off", buttonLayout)}
                        >
                            {texts.refusal(refusal)}
                        </button>
                    ) : (
                        <LessonActionButton
                            action="enroll"
                            lessonId={lesson.id}
                            variant="ink"
                            className={buttonLayout}
                        >
                            {booking("confirmSpot")}
                        </LessonActionButton>
                    )}
                    <LessonActionButton
                        action="leaveWaitlist"
                        lessonId={lesson.id}
                        variant="ghost-light"
                        className={buttonLayout}
                    >
                        {booking("leaveSpot")}
                    </LessonActionButton>
                </>
            }
        >
            {when} {t("reserved")}
        </SandNotice>
    );
}

function EventOffer({ event }: { event: MemberEvent }) {
    const t = useTranslations("home.waitlist");
    const booking = useTranslations("lessons.booking");
    const events = useTranslations("events");
    const moment = useMoment(event.startsAt);

    return (
        <SandNotice
            eyebrow={t("eyebrow")}
            title={t("title", { title: event.title })}
            actions={
                <>
                    <EventActionButton
                        action="register"
                        eventId={event.id}
                        variant="ink"
                        className={buttonLayout}
                    >
                        {booking("confirmSpot")}
                    </EventActionButton>
                    <EventActionButton
                        action="leaveWaitlist"
                        eventId={event.id}
                        variant="ghost-light"
                        className={buttonLayout}
                    >
                        {booking("leaveSpot")}
                    </EventActionButton>
                </>
            }
        >
            {t("whenAtPlace", {
                ...moment,
                place: event.location ?? events("defaultPlace"),
            })}{" "}
            {t("reserved")}
        </SandNotice>
    );
}

/** WaitlistNotice: the spot that is held for the member, to confirm or let go. */
export function WaitlistNotice({ offer }: { offer: SpotOffer }) {
    return offer.kind === "lesson" ? (
        <LessonOffer lesson={offer.lesson} />
    ) : (
        <EventOffer event={offer.event} />
    );
}

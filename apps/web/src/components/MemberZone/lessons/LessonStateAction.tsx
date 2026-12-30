import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import type { MemberLesson } from "@/memberZone/lessons";
import type { CreditRefusal } from "@/utilities/bookingRules";
import { StatusTag } from "../StatusTag";
import { buttonClasses } from "../styles";
import { LessonActionButton } from "./LessonActionButton";
import { useLessonTexts } from "./useLessonTexts";

/**
 * What a member can do with a lesson in a card or a row: a button, or a tag or word for the state.
 * The buttons sit above the link that covers the card.
 */
export function LessonStateAction({ lesson }: { lesson: MemberLesson }) {
    const t = useTranslations("lessons");
    const texts = useLessonTexts(lesson);
    const state = lesson.state;

    const buttonLabel = (word: string) =>
        `${word}: ${lesson.title}, ${texts.start}`;
    const muted = (label: string) => (
        <span className="type-app-meta text-text-muted">{label}</span>
    );
    const refused = (reason: CreditRefusal) => {
        const label = texts.refusal(reason);

        return (
            <button
                type="button"
                disabled
                data-refusal
                aria-label={buttonLabel(label)}
                className={buttonClasses("off", "relative z-10")}
            >
                {label}
            </button>
        );
    };

    switch (state.kind) {
        case "enrolled":
            return (
                <StatusTag variant="ink" icon={Check}>
                    {t("booking.enrolled")}
                </StatusTag>
            );
        case "open":
            return (
                <LessonActionButton
                    action="enroll"
                    lessonId={lesson.id}
                    variant="ghost-light"
                    label={buttonLabel(t("booking.enroll"))}
                    className="relative z-10"
                >
                    {t("booking.enroll")}
                </LessonActionButton>
            );
        case "refused":
            return refused(state.refusal);
        case "full":
            return (
                <LessonActionButton
                    action="joinWaitlist"
                    lessonId={lesson.id}
                    variant="ghost-light"
                    label={buttonLabel(t("booking.joinWaitlist"))}
                    className="relative z-10"
                >
                    {t("booking.joinWaitlist")}
                </LessonActionButton>
            );
        case "waitlisted":
            return <StatusTag variant="line">{texts.waitlistTag}</StatusTag>;
        case "spotOffered":
            return state.refusal ? (
                refused(state.refusal)
            ) : (
                <LessonActionButton
                    action="enroll"
                    lessonId={lesson.id}
                    variant="ink"
                    label={buttonLabel(t("booking.confirmSpot"))}
                    className="relative z-10"
                >
                    {t("booking.confirmSpot")}
                </LessonActionButton>
            );
        case "followed":
            return (
                <StatusTag variant="line" icon={Check}>
                    {t("booking.followed")}
                </StatusTag>
            );
        case "missed":
            return muted(t("booking.missed"));
        case "past":
            return muted(t("booking.past"));
        case "cancelled":
            return muted(t("booking.cancelled"));
        case "closed":
            return muted(t("booking.closed"));
        case "ownLesson":
            return muted(t("booking.ownLesson"));
    }
}

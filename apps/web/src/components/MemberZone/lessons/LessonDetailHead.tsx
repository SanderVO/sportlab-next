import { Check } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import React from "react";

import { getWeek } from "@/memberZone/calendar";
import type { MemberLesson } from "@/memberZone/lessons";
import type { CreditRefusal } from "@/utilities/bookingRules";
import { ActionLine, DetailHead } from "../DetailHead";
import { FactList, type FactItem } from "../FactList";
import { SandNotice } from "../SandNotice";
import { StatusTag } from "../StatusTag";
import { buttonClasses } from "../styles";
import { CancelBookingButton } from "./CancelBookingButton";
import { LessonActionButton } from "./LessonActionButton";
import { useLessonTexts } from "./useLessonTexts";

/** The disabled action of a refused state (`.app-btn-off`): its words are the refusal. */
function OffButton({ children }: { children: React.ReactNode }) {
    return (
        <button type="button" disabled className={buttonClasses("off", "h-12")}>
            {children}
        </button>
    );
}

/** DetailHead for a lesson: photo with the title, the facts and the one action that fits. */
export function LessonDetailHead({
    lesson,
    logged,
    now,
}: {
    lesson: MemberLesson;
    /** How much of the workout this member logged. */
    logged: { done: number; total: number };
    now: Date;
}) {
    const t = useTranslations("lessons");
    const format = useFormatter();
    const texts = useLessonTexts(lesson);
    const start = new Date(lesson.startDate);

    const dateLine = format.dateTime(start, {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    const monthOf = (date: Date) => format.dateTime(date, { month: "long" });
    const shortDateOf = (date: Date) =>
        format.dateTime(date, { day: "numeric", month: "long" });

    const timeValue = texts.end ? `${texts.start} – ${texts.end}` : texts.start;
    const spotsValue =
        lesson.spots !== null && lesson.freeSpots !== null
            ? t("detail.spotsFree", {
                  free: String(lesson.freeSpots),
                  total: String(lesson.spots),
              })
            : undefined;
    // Open gym costs no credit; for a coach no credit is shown at all.
    const costValue =
        lesson.type === "open_gym"
            ? t("detail.free")
            : lesson.credit
              ? texts.cost
              : undefined;
    const facts: FactItem[] = [
        { term: t("detail.time"), value: timeValue },
        {
            term:
                lesson.coaches.length > 1
                    ? t("detail.coaches")
                    : t("detail.coach"),
            value: texts.coaches ?? undefined,
        },
        { term: t("detail.spots"), value: spotsValue },
        { term: t("detail.cost"), value: costValue },
    ];

    const openLine = () => {
        const credit = lesson.credit;

        if (!credit || credit.left < 1) {
            return t("detail.freeCancelUntil", {
                time: texts.freeCancelTime,
            });
        }

        const left = String(credit.left);
        const total = String(credit.planCredits + credit.adjustments);
        const time = texts.freeCancelTime;

        if (credit.creditType === "group") {
            return t("detail.groupLeft", {
                left,
                total,
                period: monthOf(credit.period.start),
                time,
            });
        }

        const lessonWeek = getWeek(start);

        if (lessonWeek.key === getWeek(now).key) {
            return t("detail.ptLeft", { left, total, time });
        }

        return t("detail.ptLeftOtherWeek", {
            left,
            total,
            period: shortDateOf(lessonWeek.start),
            time,
        });
    };

    const newCreditsLine = (): string => {
        const credit = lesson.credit;

        if (!credit) return t("detail.askCoach");

        const firstDay = new Date(credit.period.end.getTime() + 1);

        return t("detail.newCredits", { date: shortDateOf(firstDay) });
    };

    /** What to do about a refusal, under the disabled button. */
    const refusalLine = (reason: CreditRefusal): string => {
        if (reason === "noCredits") return newCreditsLine();

        return reason === "notInSubscription"
            ? t("detail.askCoach")
            : t("detail.subscriptionInactive");
    };

    const renderAction = (): React.ReactNode => {
        const state = lesson.state;

        switch (state.kind) {
            case "open":
                return (
                    <>
                        <LessonActionButton
                            action="enroll"
                            lessonId={lesson.id}
                            variant="cta"
                        >
                            {t("booking.enroll")}
                        </LessonActionButton>
                        <ActionLine>{openLine()}</ActionLine>
                    </>
                );

            case "enrolled":
                return (
                    <>
                        <StatusTag
                            variant="ink"
                            icon={Check}
                            className="self-start"
                        >
                            {t("booking.enrolled")}
                        </StatusTag>
                        {state.canCancel ? (
                            <>
                                <ActionLine>
                                    {t("detail.enrolledCancelUntil", {
                                        time: texts.freeCancelTime,
                                    })}
                                </ActionLine>
                                <CancelBookingButton
                                    lessonId={lesson.id}
                                    title={lesson.title}
                                    startDate={lesson.startDate}
                                    creditType={
                                        lesson.credit ? texts.creditType : null
                                    }
                                    className="h-12"
                                />
                            </>
                        ) : (
                            <ActionLine>{t("detail.started")}</ActionLine>
                        )}
                    </>
                );

            case "full":
                return (
                    <>
                        <LessonActionButton
                            action="joinWaitlist"
                            lessonId={lesson.id}
                            variant="cta"
                        >
                            {t("booking.joinWaitlist")}
                        </LessonActionButton>
                        <ActionLine>
                            {lesson.waitlistCount > 0
                                ? t("detail.fullWaiting", {
                                      count: String(lesson.waitlistCount),
                                  })
                                : t("detail.fullNoWaiting")}
                        </ActionLine>
                    </>
                );

            case "waitlisted":
                return (
                    <>
                        <StatusTag variant="line" className="self-start">
                            {texts.waitlistTag}
                        </StatusTag>
                        <ActionLine>{t("detail.waiting")}</ActionLine>
                        <LessonActionButton
                            action="leaveWaitlist"
                            lessonId={lesson.id}
                            variant="ghost-light"
                        >
                            {t("booking.leaveWaitlist")}
                        </LessonActionButton>
                    </>
                );

            case "spotOffered":
                return (
                    <>
                        {state.refusal ? (
                            <OffButton>
                                {texts.refusal(state.refusal)}
                            </OffButton>
                        ) : (
                            <LessonActionButton
                                action="enroll"
                                lessonId={lesson.id}
                                variant="cta"
                            >
                                {t("booking.confirmSpot")}
                            </LessonActionButton>
                        )}
                        <LessonActionButton
                            action="leaveWaitlist"
                            lessonId={lesson.id}
                            variant="ghost-light"
                        >
                            {t("booking.leaveSpot")}
                        </LessonActionButton>
                        <ActionLine>
                            {state.refusal
                                ? refusalLine(state.refusal)
                                : lesson.credit
                                  ? t("detail.confirmCosts", {
                                        cost: texts.cost,
                                    })
                                  : t("detail.confirmFree")}
                        </ActionLine>
                    </>
                );

            case "refused":
                return (
                    <>
                        <OffButton>{texts.refusal(state.refusal)}</OffButton>
                        <ActionLine>{refusalLine(state.refusal)}</ActionLine>
                    </>
                );

            case "closed":
                return <ActionLine>{t("detail.closed")}</ActionLine>;

            case "ownLesson":
                return <ActionLine>{t("detail.ownLesson")}</ActionLine>;

            case "past": {
                const ended =
                    new Date(lesson.endDate ?? lesson.startDate).getTime() <=
                    now.getTime();

                return (
                    <ActionLine>
                        {ended ? t("detail.past") : t("detail.startedOrPast")}
                    </ActionLine>
                );
            }

            case "missed":
                return (
                    <>
                        <StatusTag variant="line" className="self-start">
                            {t("booking.missed")}
                        </StatusTag>
                        <ActionLine>{t("detail.missed")}</ActionLine>
                    </>
                );

            case "followed":
                return (
                    <>
                        <StatusTag
                            variant="line"
                            icon={Check}
                            className="self-start"
                        >
                            {t("booking.followed")}
                        </StatusTag>
                        {logged.total > 0 && (
                            <ActionLine>
                                {t("detail.logged", {
                                    done: String(logged.done),
                                    total: String(logged.total),
                                })}
                            </ActionLine>
                        )}
                    </>
                );

            case "cancelled": {
                const lines = [
                    lesson.cancelReason,
                    lesson.hasSpot && lesson.credit !== null
                        ? t("detail.creditBack")
                        : null,
                ].filter((line): line is string => Boolean(line));

                return (
                    <SandNotice title={t("detail.cancelledTitle")}>
                        {lines.length > 0 ? lines.join(" ") : undefined}
                    </SandNotice>
                );
            }
        }
    };

    return (
        <DetailHead
            image={lesson.image}
            wordmark
            tag={texts.type}
            eyebrow={dateLine}
            title={lesson.title}
            action={renderAction()}
        >
            <FactList items={facts} />
        </DetailHead>
    );
}

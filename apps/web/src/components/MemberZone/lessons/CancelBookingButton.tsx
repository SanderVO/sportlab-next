"use client";

import { useFormatter, useTranslations } from "next-intl";

import { cancelLessonEnrollment } from "@/actions/LessonEnrollmentActions";
import { CancelButton, type CancelQuestion } from "../CancelButton";

/** Cancelling at least this long before the start gives the credit back. */
const FREE_CANCELLATION_MS = 5 * 60 * 1000;

/**
 * "Afmelden" for a lesson. In time it asks whether to cancel and says the credit comes back;
 * within five minutes it warns the credit stays used; once the lesson has started it only says
 * so and offers no confirmation. Reused on detail pages and Overzicht.
 */
export function CancelBookingButton({
    lessonId,
    title,
    startDate,
    creditType,
    variant,
    className,
}: {
    lessonId: number;
    title: string;
    /** ISO start of the lesson. */
    startDate: string;
    /** The credit the booking used; null when it used none (open gym, a coach). */
    creditType: "group" | "pt" | null;
    variant?: "ghost-light" | "ghost-dark";
    className?: string;
}) {
    const t = useTranslations("lessons.cancel");
    const format = useFormatter();
    const start = new Date(startDate);

    const question = (now: Date): CancelQuestion => {
        const remaining = start.getTime() - now.getTime();

        if (remaining <= 0) return { title: t("started"), canCancel: false };

        const isInTime = remaining >= FREE_CANCELLATION_MS;
        const text = isInTime
            ? t("lesson", {
                  title,
                  date: format.dateTime(start, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                  }),
                  time: format.dateTime(start, {
                      hour: "2-digit",
                      minute: "2-digit",
                  }),
              })
            : t("startsIn", { count: Math.floor(remaining / 60000) });
        const credit =
            creditType && t(`${creditType}${isInTime ? "Back" : "Lost"}`);

        return {
            title: isInTime ? t("title") : t("titleLate"),
            text: credit ? `${text} ${credit}` : text,
            canCancel: true,
        };
    };

    return (
        <CancelButton
            action={() => cancelLessonEnrollment(lessonId)}
            question={question}
            variant={variant}
            className={className}
        />
    );
}

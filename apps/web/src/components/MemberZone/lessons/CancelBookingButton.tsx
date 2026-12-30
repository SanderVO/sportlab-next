"use client";

import { useFormatter, useTranslations } from "next-intl";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { cancelLessonEnrollment } from "@/actions/LessonEnrollmentActions";
import { cn } from "@/utilities/ui";
import { ConfirmDialog } from "../ConfirmDialog";
import { buttonClasses } from "../styles";

/** How often the dialog's clock ticks: only while it is open. */
const CLOCK_TICK_MS = 2000;

/** Cancelling at least this long before the start gives the credit back. */
const FREE_CANCELLATION_MS = 5 * 60 * 1000;

type BookingPhase = "inTime" | "late" | "started";

const phaseAt = (startMs: number, nowMs: number): BookingPhase => {
    const remaining = startMs - nowMs;

    if (remaining <= 0) return "started";
    if (remaining >= FREE_CANCELLATION_MS) return "inTime";

    return "late";
};

/**
 * "Afmelden" with its confirmation dialog. In time it asks whether to cancel and says the
 * credit comes back; within five minutes it warns the credit stays used; once the lesson has
 * started it only says so and offers no confirmation. Reused on detail pages and Overzicht.
 */
export function CancelBookingButton({
    lessonId,
    title,
    startDate,
    creditType,
    variant = "ghost-light",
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
    const t = useTranslations("lessons");
    const common = useTranslations("common");
    const format = useFormatter();
    const [open, setOpen] = useState(false);
    const [clock, setClock] = useState<Date | null>(null);
    const [error, setError] = useState<string | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const focusTargetRef = useRef<HTMLElement | null>(null);
    const focusPendingRef = useRef(false);

    const start = new Date(startDate);

    const phase: BookingPhase | null =
        open && clock ? phaseAt(start.getTime(), clock.getTime()) : null;
    const started = phase === "started";

    // Tick only while the dialog is open, so the phase follows the clock.
    useEffect(() => {
        if (!open) return;

        const timer = window.setInterval(
            () => setClock(new Date()),
            CLOCK_TICK_MS,
        );

        return () => window.clearInterval(timer);
    }, [open]);

    const focusAfterCancel = useCallback(() => {
        const target = focusTargetRef.current;

        focusPendingRef.current = false;

        if (!target || !target.isConnected) return;

        if (!target.hasAttribute("tabindex")) {
            target.setAttribute("tabindex", "-1");
        }
        target.focus();
    }, []);

    // Once the dialog has closed, the opener ("Afmelden") may be gone after the refresh.
    useEffect(() => {
        if (!open && focusPendingRef.current) focusAfterCancel();
    }, [open, focusAfterCancel]);

    // If the page refresh unmounts this button while the dialog is still open, the dialog
    // disappears with it; still move focus out before it lands on <body>.
    useEffect(
        () => () => {
            if (!focusPendingRef.current) return;

            window.setTimeout(() => {
                if (focusPendingRef.current) focusAfterCancel();
            }, 0);
        },
        [focusAfterCancel],
    );

    // When the lesson starts while the dialog is open, the confirm button is hidden; keep
    // focus on the remaining "Terug" button instead of losing it.
    useEffect(() => {
        if (!open || !started) return;

        wrapperRef.current
            ?.querySelector<HTMLButtonElement>("dialog button")
            ?.focus();
    }, [open, started]);

    const openDialog = () => {
        const button = buttonRef.current;

        focusTargetRef.current =
            button?.closest<HTMLElement>("[data-lesson-action]") ??
            button?.closest<HTMLElement>("section, article, li") ??
            null;
        focusPendingRef.current = false;
        setError(null);
        setClock(new Date());
        setOpen(true);
    };

    const closeDialog = () => {
        setOpen(false);
        setError(null);
    };

    const confirm = async () => {
        if (!phase || phase === "started") return;

        setError(null);

        try {
            const result = await cancelLessonEnrollment(lessonId);

            if (!result.ok) {
                setError(result.error);
                return;
            }

            focusPendingRef.current = true;
            setOpen(false);
        } catch {
            setError(common("genericError"));
        }
    };

    const dateText = format.dateTime(start, {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    const timeText = format.dateTime(start, {
        hour: "2-digit",
        minute: "2-digit",
    });
    const creditBack =
        creditType === "group"
            ? t("cancel.groupBack")
            : creditType === "pt"
              ? t("cancel.ptBack")
              : null;
    const creditLost =
        creditType === "group"
            ? t("cancel.groupLost")
            : creditType === "pt"
              ? t("cancel.ptLost")
              : null;

    let dialogTitle = t("cancel.title");
    let dialogBody: React.ReactNode = null;

    if (phase === "late") {
        dialogTitle = t("cancel.titleLate");
        const startsIn = t("cancel.startsIn", {
            count: Math.max(
                0,
                Math.floor(
                    (start.getTime() - (clock ?? start).getTime()) / 60000,
                ),
            ),
        });
        const text = creditLost ? `${startsIn} ${creditLost}` : startsIn;

        dialogBody = <p className="m-0 type-body text-text-body">{text}</p>;
    } else if (phase === "inTime") {
        const lessonLine = t("cancel.lesson", {
            title,
            date: dateText,
            time: timeText,
        });
        const text = creditBack ? `${lessonLine} ${creditBack}` : lessonLine;

        dialogBody = <p className="m-0 type-body text-text-body">{text}</p>;
    } else if (phase === "started") {
        dialogTitle = t("cancel.started");
    }

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={openDialog}
                className={buttonClasses(variant, cn("w-full", className))}
            >
                {t("detail.cancel")}
            </button>
            <div ref={wrapperRef}>
                <ConfirmDialog
                    open={open}
                    onClose={closeDialog}
                    title={dialogTitle}
                    cancelLabel={t("cancel.back")}
                    confirmLabel={started ? undefined : t("cancel.confirm")}
                    onConfirm={confirm}
                    error={error}
                >
                    {dialogBody}
                </ConfirmDialog>
            </div>
        </>
    );
}

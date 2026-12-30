"use client";

import { useTranslations } from "next-intl";
import React, { useCallback, useEffect, useRef, useState } from "react";

import type { ActionResult } from "@/actions/lessonActionContext";
import { cn } from "@/utilities/ui";
import { ConfirmDialog } from "./ConfirmDialog";
import { buttonClasses } from "./styles";

/** How often the dialog's clock ticks: only while it is open. */
const CLOCK_TICK_MS = 2000;

/** What the dialog asks at a moment. */
export type CancelQuestion = {
    title: string;
    text?: string;
    /** False once it has started: the dialog then only says so. */
    canCancel: boolean;
};

/**
 * "Afmelden" for a lesson or an event, with its confirmation dialog. The question follows the
 * clock while the dialog is open.
 */
export function CancelButton({
    action,
    question,
    variant = "ghost-light",
    className,
}: {
    action: () => Promise<ActionResult>;
    question: (now: Date) => CancelQuestion;
    variant?: "ghost-light" | "ghost-dark";
    className?: string;
}) {
    const t = useTranslations("lessons");
    const common = useTranslations("common");
    const [open, setOpen] = useState(false);
    const [clock, setClock] = useState<Date | null>(null);
    const [error, setError] = useState<string | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const focusTargetRef = useRef<HTMLElement | null>(null);
    const focusPendingRef = useRef(false);

    const asked = open && clock ? question(clock) : null;
    const canCancel = asked?.canCancel ?? false;
    const started = asked !== null && !canCancel;

    // Tick only while the dialog is open, so the question follows the clock.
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

    // When it starts while the dialog is open, the confirm button is hidden; keep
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
            button?.closest<HTMLElement>("[data-detail-action]") ??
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
        if (!canCancel) return;

        setError(null);

        try {
            const result = await action();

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
                    title={asked?.title ?? ""}
                    cancelLabel={t("cancel.back")}
                    confirmLabel={started ? undefined : t("cancel.confirm")}
                    onConfirm={confirm}
                    error={error}
                >
                    {asked?.text && (
                        <p className="m-0 type-body text-text-body">
                            {asked.text}
                        </p>
                    )}
                </ConfirmDialog>
            </div>
        </>
    );
}

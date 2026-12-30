"use client";

import React, { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/utilities/ui";
import { buttonClasses } from "./styles";

/**
 * A confirmation over the page (`.app-dialog`): one question, one cancel and one confirm.
 * A real `<dialog>` opened with `showModal()`, so focus moves in, Escape and the cancel
 * button close it and focus returns to the opener on its own. Centred on the web, a bottom
 * sheet (`.app-sheet`) on phones. While it is busy (`pending`, or an async `onConfirm`
 * still running) it cannot be closed or confirmed twice. No red, no orange.
 */
export function ConfirmDialog({
    open,
    onClose,
    title,
    children,
    cancelLabel,
    confirmLabel,
    onConfirm,
    pending = false,
    error,
}: {
    /** Shown (and focused) while true; the caller closes it again through onClose. */
    open: boolean;
    onClose: () => void;
    title: string;
    /** The question itself, e.g. "De les begint over 4 minuten." */
    children?: React.ReactNode;
    cancelLabel: string;
    /** Leave out when there is nothing left to confirm: only the cancel button stays. */
    confirmLabel?: string;
    /** May be async: the dialog stays locked until the returned promise settles. */
    onConfirm: () => void | Promise<void>;
    /** Set by the caller while the confirm is running. */
    pending?: boolean;
    /** What went wrong, shown as an alert above the buttons. */
    error?: string | null;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    // Distinguishes our own close() from the user's, so onClose runs once per close.
    const closingOurselves = useRef(false);
    const [confirming, setConfirming] = useState(false);
    const busy = pending || confirming;
    const titleId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            closingOurselves.current = true;
            dialog.close();
        }
    }, [open]);

    const handleConfirm = () => {
        if (busy) return;

        setConfirming(true);
        Promise.resolve(onConfirm())
            .catch(() => {
                // The caller reports what went wrong through the error prop.
            })
            .finally(() => {
                setConfirming(false);
            });
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                if (busy) event.preventDefault();
            }}
            onClose={() => {
                if (closingOurselves.current) {
                    closingOurselves.current = false;
                    return;
                }
                // Chrome closes a modal with a second Escape even though the
                // first cancel was prevented: reopen, so the dialog stays in
                // sync with `open` while it is busy.
                if (busy && open) {
                    dialogRef.current?.showModal();
                    return;
                }
                onClose();
            }}
            className={cn(
                // flex only while open: an always-on display would override the
                // browser's dialog:not([open]) { display: none }.
                open && "flex",
                // Preflight resets margins, so a modal dialog no longer centres
                // itself: m-auto puts it back, and the height cap makes long
                // content scroll instead of running off the screen.
                "app-dialog-scrim m-auto max-h-svh w-120 max-w-full overflow-y-auto flex-col gap-4.5 rounded-card border border-line bg-surface-raised p-space-28",
                // Phones: the bottom sheet, with its grab handle and full-width buttons.
                "max-md:mb-0 max-md:mt-auto max-md:w-full max-md:gap-4 max-md:rounded-t-tv max-md:rounded-b-none max-md:border-0 max-md:px-space-24 max-md:pt-3 max-md:pb-10",
            )}
        >
            <div
                aria-hidden
                className="hidden max-md:mx-auto max-md:block max-md:h-1.25 max-md:w-10 max-md:rounded-[3px] max-md:bg-line"
            />
            <h2 id={titleId} className="m-0 type-app-h2 text-text-strong">
                {title}
            </h2>
            {children}
            {error && (
                <p role="alert" className="m-0 type-body text-text-strong">
                    {error}
                </p>
            )}
            <div className="flex flex-wrap justify-end gap-3">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={busy}
                    className={buttonClasses(
                        "ghost-light",
                        "max-md:h-12 max-md:flex-1",
                    )}
                >
                    {cancelLabel}
                </button>
                {confirmLabel && (
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={busy}
                        className={buttonClasses(
                            "ink",
                            "max-md:h-12 max-md:flex-1",
                        )}
                    >
                        {confirmLabel}
                    </button>
                )}
            </div>
        </dialog>
    );
}

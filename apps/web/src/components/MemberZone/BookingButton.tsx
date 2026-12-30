"use client";

import { useTranslations } from "next-intl";
import React, { useState, useTransition } from "react";

import type { ActionResult } from "@/actions/lessonActionContext";
import { cn } from "@/utilities/ui";
import { buttonClasses, type ButtonVariant } from "./styles";

export type BookingButtonProps = {
    variant: ButtonVariant;
    children: React.ReactNode;
    /** For screen readers when the text alone isn't clear: "Inschrijven voor Hyrox, 18:30". */
    label?: string;
    className?: string;
};

/**
 * A booking button for lessons and events: runs the action, is disabled while it runs, and shows the server's answer
 * under it when it is refused. On success the page refreshes itself (the action revalidates).
 */
export function BookingButton({
    action,
    variant,
    children,
    label,
    className,
}: BookingButtonProps & { action: () => Promise<ActionResult> }) {
    const t = useTranslations("common");
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    const run = () => {
        setError(null);
        startTransition(async () => {
            try {
                const result = await action();

                if (!result.ok) setError(result.error);
            } catch {
                setError(t("genericError"));
            }
        });
    };

    return (
        <div className={cn("flex flex-col gap-2", className)}>
            <button
                type="button"
                onClick={run}
                disabled={isPending}
                aria-label={label}
                aria-busy={isPending}
                className={buttonClasses(variant, "w-full")}
            >
                {children}
            </button>
            {error && (
                <p role="alert" className="m-0 type-app-meta text-text-strong">
                    {error}
                </p>
            )}
        </div>
    );
}

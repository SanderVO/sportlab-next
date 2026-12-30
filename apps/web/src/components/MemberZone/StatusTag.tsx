import { Check, type LucideIcon } from "lucide-react";
import React from "react";

import { cn } from "@/utilities/ui";

/** The grounds a status tag sits on: a themed card, or the fixed dark panel / a photo. */
export type StatusTagVariant = "ink" | "line" | "on-dark" | "on-photo";

const variantClasses: Record<StatusTagVariant, string> = {
    // Filled (`.app-tag.ink`): surface-inverse with its own label colour.
    ink: "bg-surface-inverse text-on-inverse h-8 px-3.5 max-md:h-7 max-md:px-2.5",
    // Outlined (`.app-tag.line`) on a themed ground.
    line: "border border-text-strong text-text-strong h-8 px-3.5 max-md:h-7 max-md:px-2.5",
    // On the fixed dark panel: 28px tall.
    "on-dark":
        "border border-text-on-panel-eyebrow text-white h-7 px-3 max-md:px-2.5",
    // On a photo (`.app-tag.on-photo`): ink behind the same outline.
    "on-photo":
        "border border-text-on-panel-eyebrow bg-ink/72 text-white h-7 px-3 max-md:px-2.5",
};

/**
 * A status label (`.app-tag`): a pill in spaced caps, 32px on the web and 28px on phones, never
 * a link. `icon` is a Lucide icon at 14px, stroke 2 (`check` stroke 3, like "Ingeschreven").
 */
export function StatusTag({
    variant,
    icon: Icon,
    children,
    className,
}: {
    variant: StatusTagVariant;
    icon?: LucideIcon;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill type-app-tag uppercase max-md:gap-1",
                variantClasses[variant],
                className,
            )}
        >
            {Icon && (
                <Icon
                    size={14}
                    strokeWidth={Icon === Check ? 3 : 2}
                    aria-hidden
                />
            )}
            {children}
        </span>
    );
}

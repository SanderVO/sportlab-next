import React from "react";

import { cn } from "@/utilities/ui";

/**
 * The dark panel (`.app-panel.sl-dark`), e.g. "Volgende les" on Overzicht: the warm gym-light
 * glow instead of a flat fill, dark in both themes, so it is the one dark surface in light.
 * In the dark theme it gets a 1px `line-panel` edge, so it doesn't melt into the page.
 */
export function DarkPanel({
    labelledBy,
    children,
    className,
}: {
    /** The id of the panel's title. */
    labelledBy?: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section
            aria-labelledby={labelledBy}
            className={cn(
                "flex min-w-0 flex-col gap-space-28 rounded-card bg-dark-glow p-space-32 text-text-on-panel max-md:gap-space-22 max-md:p-space-24",
                "dark-theme:border dark-theme:border-line-panel",
                className,
            )}
        >
            {children}
        </section>
    );
}

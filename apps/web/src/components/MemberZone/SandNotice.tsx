import React from "react";

import { cn } from "@/utilities/ui";

const headings = { 2: "h2", 3: "h3", 4: "h4" } as const;

/**
 * A notice in `sand` (`.app-notice`): the eyebrow, a title, one text and the actions side by
 * side. Always `data-theme="light"`, so it stays sand with ink text in the dark theme too.
 */
export function SandNotice({
    eyebrow,
    title,
    headingLevel = 2,
    children,
    actions,
    className,
}: {
    eyebrow?: string;
    title: string;
    /** The notice title's heading level; h2 unless it sits under a bigger heading. */
    headingLevel?: 2 | 3 | 4;
    /** One text line under the title. */
    children?: React.ReactNode;
    /** Buttons, e.g. "Bevestig plek" (ink) and "Laat plek gaan" (ghost-light). */
    actions?: React.ReactNode;
    className?: string;
}) {
    const Heading = headings[headingLevel];

    return (
        <section
            data-theme="light"
            className={cn(
                "flex flex-wrap items-center gap-x-space-24 gap-y-4 rounded-card bg-sand px-space-28 py-space-22 text-text-body max-md:p-5",
                className,
            )}
        >
            <div className="flex min-w-0 flex-col gap-1.5 flex-[1_1_420px] max-md:basis-60">
                {eyebrow && (
                    <p className="m-0 type-eyebrow text-text-muted uppercase">
                        {eyebrow}
                    </p>
                )}
                <Heading className="m-0 type-app-notice-title text-ink">
                    {title}
                </Heading>
                {children && (
                    <p className="m-0 type-web-small text-text-body max-md:type-body">
                        {children}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex flex-wrap gap-2.5 max-md:w-full">
                    {actions}
                </div>
            )}
        </section>
    );
}

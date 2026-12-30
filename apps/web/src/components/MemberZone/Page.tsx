import React from "react";

import { cn } from "@/utilities/ui";

/** Page heading block: optional eyebrow, `app-h1`, optional muted line. */
export function PageHeading({
    eyebrow,
    title,
    intro,
}: {
    eyebrow?: string;
    title: string;
    intro?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-3 max-md:gap-space-8">
            {eyebrow && (
                <p className="m-0 type-eyebrow text-text-eyebrow uppercase">
                    {eyebrow}
                </p>
            )}
            <h1 className="m-0 type-app-h1 text-text-strong">{title}</h1>
            {intro && (
                <p className="m-0 type-web-small text-text-muted">{intro}</p>
            )}
        </div>
    );
}

/**
 * `surface-card` card (`.app-card`) with an optional `app-h2` title. `aside` sits right of the
 * title (`.app-card-hd`); `flush` drops the padding and gaps for parts that bring their own.
 */
export function Card({
    id,
    eyebrow,
    title,
    aside,
    flush = false,
    children,
}: {
    /** With a title, also links the section to it with aria-labelledby. */
    id?: string;
    /** Above the title; `aside` is then centred against both lines. */
    eyebrow?: string;
    title?: string;
    /** Right of the title, e.g. a link or a count. */
    aside?: React.ReactNode;
    /** `.app-card.flush`: no padding, no gap, clipped corners (a MediaFrame on top). */
    flush?: boolean;
    children: React.ReactNode;
}) {
    const titleId = id && title ? `${id}-title` : undefined;

    return (
        <section
            id={id}
            aria-labelledby={titleId}
            className={cn(
                "flex flex-col rounded-card bg-surface-card",
                // One set or the other: tailwind-merge does not know our
                // *-space-* names, so an override would keep both classes.
                flush
                    ? "gap-0 overflow-hidden p-0 max-md:p-0"
                    : "gap-space-16 p-space-28 max-md:p-space-22",
            )}
        >
            {(title || aside) && (
                <div
                    className={cn(
                        "flex flex-wrap justify-between gap-4",
                        eyebrow ? "items-center" : "items-baseline",
                    )}
                >
                    {title && (
                        <div className="min-w-0">
                            {eyebrow && (
                                <p className="m-0 type-eyebrow text-text-eyebrow uppercase">
                                    {eyebrow}
                                </p>
                            )}
                            <h2
                                id={titleId}
                                className="m-0 type-app-h2 break-words text-text-strong"
                            >
                                {title}
                            </h2>
                        </div>
                    )}
                    {aside}
                </div>
            )}
            {children}
        </section>
    );
}

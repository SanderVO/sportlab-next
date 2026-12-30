import React from "react";

import { cn } from "@/utilities/ui";

/**
 * A two-column row that wraps from wide screens down (`.app-row`): a `RowWide` plus a
 * `RowSide`, two `RowHalf`es, or whatever the page needs, with 24px between them.
 */
export function Row({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex flex-wrap items-stretch gap-space-24",
                className,
            )}
        >
            {children}
        </div>
    );
}

/** The column that takes all the room (`.wide`), with the narrow one beside it. */
export function RowWide({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("min-w-0 flex-[999_1_620px]", className)}>
            {children}
        </div>
    );
}

/** The narrow column beside the wide one (`.side`). */
export function RowSide({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("min-w-0 flex-[1_1_340px]", className)}>
            {children}
        </div>
    );
}

/** One of two equal columns (`.half`). */
export function RowHalf({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("min-w-0 flex-[1_1_420px]", className)}>
            {children}
        </div>
    );
}

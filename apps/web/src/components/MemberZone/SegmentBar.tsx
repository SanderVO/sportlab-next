import React from "react";

import { cn } from "@/utilities/ui";

/** `.app-segs` (credits) or `.app-weeks` (program weeks): only the bar's look differs. */
export type SegmentBarVariant = "segs" | "weeks";

const barClasses: Record<SegmentBarVariant, string> = {
    // .app-segs: outlined cells, the used ones filled.
    segs: "h-2.5 rounded-[3px] border-[1.5px] border-control-border max-md:h-2 max-md:rounded-[2px]",
    // .app-weeks: filled cells on a line, the done ones in surface-inverse.
    weeks: "h-2 rounded-[2px] bg-line max-md:h-1.5",
};

const filledClasses: Record<SegmentBarVariant, string> = {
    segs: "bg-surface-inverse border-surface-inverse",
    weeks: "bg-surface-inverse",
};

/**
 * The decorative progress bar next to a number (`.app-segs` / `.app-weeks`): one cell per
 * credit or week, `filled` of them on. The text says the same in words, so the bar itself is
 * an image with a label, not a list.
 */
export function SegmentBar({
    total,
    filled,
    label,
    variant = "segs",
    className,
}: {
    /** How many cells there are, e.g. 9 credits or 12 weeks. */
    total: number;
    /** How many are used or done. */
    filled: number;
    /** What the bar shows, e.g. "1 van 9 groepscredits gebruikt, 8 over". */
    label: string;
    variant?: SegmentBarVariant;
    className?: string;
}) {
    return (
        <div
            role="img"
            aria-label={label}
            className={cn("grid gap-1 max-md:gap-0.75", className)}
            style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        >
            {Array.from({ length: total }, (_, index) => (
                <span
                    key={index}
                    className={cn(
                        barClasses[variant],
                        index < filled && filledClasses[variant],
                    )}
                />
            ))}
        </div>
    );
}

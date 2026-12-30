import React from "react";

import { cn } from "@/utilities/ui";

/** One fact: a row without a value is left out, e.g. an event without a place. */
export type FactItem = {
    term: string;
    value?: React.ReactNode;
};

const hasValue = (value: React.ReactNode) =>
    value !== null && value !== undefined && value !== "";

/**
 * The facts of a lesson, event or program (`.app-facts`): a real `<dl>`, a row per fact with
 * the term muted on the left and the value strong and right-aligned.
 */
export function FactList({
    items,
    className,
}: {
    items: readonly FactItem[];
    className?: string;
}) {
    const rows = items.filter(({ value }) => hasValue(value));

    return (
        <dl className={cn("m-0 flex flex-col", className)}>
            {rows.map(({ term, value }) => (
                <div
                    key={term}
                    className="flex justify-between gap-space-16 border-t border-line py-3"
                >
                    <dt className="type-body text-text-muted">{term}</dt>
                    <dd className="m-0 text-right font-semibold type-body text-text-strong">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

import React from "react";

/** One line of a history (`.app-hist`): what and when on the left, the value on the right. */
export function HistoryRow({
    title,
    meta,
    value,
}: {
    title: React.ReactNode;
    meta?: React.ReactNode;
    value: React.ReactNode;
}) {
    return (
        <span className="flex items-center justify-between gap-space-16 py-3.5">
            <span className="flex min-w-0 flex-col">
                <span className="type-app-row-title break-words text-text-strong">
                    {title}
                </span>
                {meta && (
                    <span className="block type-app-meta break-words text-text-muted first-letter:uppercase">
                        {meta}
                    </span>
                )}
            </span>
            <span className="flex-none type-app-row-title whitespace-nowrap text-text-strong tabular-nums">
                {value}
            </span>
        </span>
    );
}

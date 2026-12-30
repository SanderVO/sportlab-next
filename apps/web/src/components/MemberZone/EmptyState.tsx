import React from "react";

import { cn } from "@/utilities/ui";

/**
 * An empty state that is designed, not blank (`.app-dayempty`): a title, one line about what
 * will appear or what to do instead, and an optional action under it.
 */
export function EmptyState({
    title,
    children,
    action,
    className,
}: {
    title: string;
    /** One line, e.g. "Kies een andere dag, of kijk in de volgende week." */
    children?: React.ReactNode;
    action?: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex flex-col gap-1 border-t border-line pt-space-28 pb-2",
                className,
            )}
        >
            <p className="m-0 type-app-row-title text-text-strong">{title}</p>
            {children && (
                <p className="m-0 type-app-meta text-text-muted">{children}</p>
            )}
            {action && <div className="mt-2 self-start">{action}</div>}
        </div>
    );
}

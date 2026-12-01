import { cn } from "@/utilities/ui";
import * as React from "react";

/**
 * A field in the form card's two-column grid: half width when the form
 * builder sets a width under 100, otherwise the full row. One column on phones.
 */
export const Width: React.FC<{
    children: React.ReactNode;
    className?: string;
    width?: number | string;
}> = ({ children, className, width }) => {
    const half = width !== undefined && width !== null && Number(width) < 100;

    return (
        <div className={cn("flex flex-col", !half && "md:col-span-2", className)}>
            {children}
        </div>
    );
};

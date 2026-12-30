import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

import { cn } from "@/utilities/ui";
import { focusRing } from "./styles";

/** The back link above a detail page (`.app-crumb`): "‹ Lessen", 44px tall, no underline. */
export function BackLink({
    href,
    children,
    className,
}: {
    href: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <Link
            href={href}
            className={cn(
                "inline-flex min-h-11 items-center gap-1 self-start type-button text-text-strong no-underline",
                focusRing,
                className,
            )}
        >
            <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
            {children}
        </Link>
    );
}

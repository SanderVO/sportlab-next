import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

import { cn } from "@/utilities/ui";
import { focusRing } from "./styles";

/** The back link above a detail page (`.app-crumb`): "‹ Lessen", 44px tall, no underline. The
 * negative margins take back most of the page's gap, which would leave too much air around it. */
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
                "-my-6 inline-flex min-h-11 items-center gap-1 self-start max-md:-mt-3 max-md:-mb-5 type-button text-text-strong no-underline",
                focusRing,
                className,
            )}
        >
            <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
            {children}
        </Link>
    );
}

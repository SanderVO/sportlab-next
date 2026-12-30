import React from "react";

import { cn } from "@/utilities/ui";
import { MemberImage } from "./MemberImage";
import type { MemberImageInput } from "./memberImageSrc";

/**
 * The lesson's image as a small square with the date on top (`.app-thumb`), for the compact
 * lists on Lessen: 56px (`s`), 64px (`l`), 52px on phones. The image sits under an ink shade
 * (`dim` for cancelled lessons), with the weekday and date centred on top of it.
 */
export function LessonThumb({
    image,
    weekday,
    day,
    size = "s",
    dim = false,
    className,
}: {
    image: MemberImageInput;
    /** Ready-made short weekday, e.g. "DI". */
    weekday: string;
    /** Ready-made day of the month, e.g. "12". */
    day: string;
    size?: "s" | "l";
    /** 78% shade instead of 50%: the lesson is cancelled. */
    dim?: boolean;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "relative flex-none overflow-hidden rounded-chip bg-dark-glow max-md:size-13",
                size === "l" ? "size-16" : "size-14",
                className,
            )}
        >
            <MemberImage
                image={image}
                width={64}
                height={64}
                wordmark={false}
            />
            <div
                aria-hidden
                className={cn(
                    "absolute inset-0",
                    dim ? "bg-ink/78" : "bg-ink/50",
                )}
            />
            <span className="relative flex h-full flex-col items-center justify-center gap-0.5">
                <span className="type-eyebrow-s text-sand uppercase">
                    {weekday}
                </span>
                <span
                    className={cn(
                        "text-white",
                        size === "l"
                            ? "type-app-thumb-date-l"
                            : "type-app-thumb-date",
                    )}
                >
                    {day}
                </span>
            </span>
        </div>
    );
}

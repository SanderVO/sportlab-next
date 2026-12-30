import React from "react";

import { cn } from "@/utilities/ui";
import { MemberImage } from "./MemberImage";
import type { MemberImageInput } from "./memberImageSrc";

/** `.app-media` sizes: the lesson card (140px), the event card (200px) and detail pages (320px). */
export type MediaFrameSize = "card" | "event" | "detail";

const frameClasses: Record<MediaFrameSize, string> = {
    // .app-lcard .app-media
    card: "h-35 max-md:h-33",
    // .app-media
    event: "h-50 max-md:h-35",
    // .app-media.l
    detail: "h-80 max-md:h-60",
};

const tagSlotClasses: Record<MediaFrameSize, string> = {
    // .app-lcard .app-media .app-tag
    card: "top-3.5 left-3.5",
    // .app-media .app-tag, 16px on phones
    event: "top-5 left-5 max-md:top-4 max-md:left-4",
    detail: "top-5 left-5 max-md:top-4 max-md:left-4",
};

const footSlotClasses: Record<MediaFrameSize, string> = {
    // .app-lcard-time
    card: "bottom-3 left-3.5 gap-2",
    // .app-media-foot, 16/14px on phones
    event: "bottom-4.5 left-5 right-5 gap-3 max-md:bottom-3.5 max-md:left-4 max-md:right-4 max-md:gap-2.5",
    detail: "bottom-4.5 left-5 right-5 gap-3 max-md:bottom-3.5 max-md:left-4 max-md:right-4 max-md:gap-2.5",
};

/* The frame each size asks the CDN for, at 1x: the height is fixed, the width is the usual
   card width, so a caller with a tighter layout passes `sizes` instead. */
const frameWidths: Record<MediaFrameSize, number> = {
    card: 240,
    event: 280,
    detail: 600,
};

const frameHeights: Record<MediaFrameSize, number> = {
    card: 140,
    event: 200,
    detail: 320,
};

/**
 * The image frame of the lesson and event cards and the detail pages (`.app-media`): the image
 * over the dark glow and the photo overlay, a `StatusTag` top-left, and the foot content
 * (date, title) at the bottom. The image always shows something: the fallback carries the
 * glow, and `wordmark` (lessons only) puts the `SPORTLAB` wordmark on it.
 */
export function MediaFrame({
    size = "card",
    image,
    tag,
    wordmark = true,
    children,
    sizes,
    className,
}: {
    size?: MediaFrameSize;
    image: MemberImageInput;
    /** Top-left, e.g. a `StatusTag` with the lesson type. */
    tag?: React.ReactNode;
    /** The `SPORTLAB` wordmark on the fallback image: lessons only, events show the glow. */
    wordmark?: boolean;
    /** The foot content (`.app-media-foot`): date and title, in white. */
    children?: React.ReactNode;
    /** next/image `sizes` when the frame is not the usual card width. */
    sizes?: string;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "relative overflow-hidden bg-dark-glow",
                frameClasses[size],
                className,
            )}
        >
            <MemberImage
                image={image}
                width={frameWidths[size]}
                height={frameHeights[size]}
                sizes={sizes}
                wordmark={wordmark}
                eager={size === "detail"}
            />
            <div aria-hidden className="absolute inset-0 bg-photo-overlay" />
            {tag && (
                <div className={cn("absolute", tagSlotClasses[size])}>
                    {tag}
                </div>
            )}
            {children && (
                <div
                    className={cn(
                        "absolute flex items-end",
                        footSlotClasses[size],
                    )}
                >
                    {children}
                </div>
            )}
        </div>
    );
}

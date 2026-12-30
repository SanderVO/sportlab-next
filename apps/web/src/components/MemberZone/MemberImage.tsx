"use client";

import OptimizedImage from "@/images/OptimizedImage";
import type { Media } from "@/payload-types";
import React from "react";

import { cn } from "@/utilities/ui";
import { FALLBACK_IMAGE_URL } from "./config";
import { memberImageSrc, type MemberImageInput } from "./memberImageSrc";

/* Literal class strings: a dynamic `object-${position}` would never be generated. */
const mobilePositionClasses: Record<
    NonNullable<Media["objectPositionMobile"]>,
    string
> = {
    center: "object-center",
    top: "object-top",
    bottom: "object-bottom",
    left: "object-left",
    right: "object-right",
};

const desktopPositionClasses: Record<
    NonNullable<Media["objectPositionDesktop"]>,
    string
> = {
    center: "lg:object-center",
    top: "lg:object-top",
    bottom: "lg:object-bottom",
    left: "lg:object-left",
    right: "lg:object-right",
};

/**
 * The lesson/event image (`.sl-photo`): fills its parent (`object-cover`), `alt=""` because the
 * title next to it says what it is. `width`/`height` are the frame at 1x: the CDN is asked for
 * twice the height with `fit=cover`, never the full upload. Without a usable image the fallback
 * (Assets › Fallbacks) shows the glow, with the `SPORTLAB` wordmark as live text on top unless
 * `wordmark` is false.
 */
export function MemberImage({
    image,
    width,
    height,
    sizes,
    wordmark = true,
    eager = false,
    className,
}: {
    image: MemberImageInput;
    /** The frame this image is drawn in, at 1x. */
    width: number;
    /** The frame's height at 1x; the CDN request always uses twice this. */
    height: number;
    /** next/image `sizes` for this frame's real display width; defaults to `width`px. */
    sizes?: string;
    /** Show the `SPORTLAB` wordmark over the fallback image. */
    wordmark?: boolean;
    /** Load right away: for the large photo at the top of a page. */
    eager?: boolean;
    className?: string;
}) {
    const src = memberImageSrc(image);
    const media = typeof image === "object" && image !== null ? image : null;

    const imgClasses = cn(
        "object-cover",
        media?.objectPositionMobile &&
            mobilePositionClasses[media.objectPositionMobile],
        media?.objectPositionDesktop &&
            desktopPositionClasses[media.objectPositionDesktop],
        className,
    );

    return (
        <>
            <OptimizedImage
                alt=""
                fill
                fit="cover"
                customHeight={height * 2}
                loading={eager ? "eager" : "lazy"}
                sizes={sizes ?? `${width}px`}
                src={src ?? FALLBACK_IMAGE_URL}
                className={imgClasses}
            />
            {!src && wordmark && (
                <span
                    aria-hidden
                    className="absolute inset-0 flex items-center justify-center type-app-fb-wordmark text-line-panel"
                >
                    Sportlab
                </span>
            )}
        </>
    );
}

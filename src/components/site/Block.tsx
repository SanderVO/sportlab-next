import { Media } from "@/components/Media";
import type { Media as MediaType } from "@/payload-types";
import { cn } from "@/utilities/ui";
import React from "react";

/**
 * Shared parts of the page blocks ("Sportlab page blocks" design, b-*).
 * Colours come from the block's ground (the tone-* utilities).
 */

/** The block container (.b-wrap). A panel already has its own padding. */
export function Wrap({
    panel,
    className,
    children,
}: {
    panel?: boolean;
    className?: string;
    children: React.ReactNode;
}) {
    return <div className={cn(!panel && "b-wrap", className)}>{children}</div>;
}

export function Eyebrow({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <p className={cn("type-b-eb m-0 text-tone-eyebrow", className)}>
            {children}
        </p>
    );
}

export type TitleStyle = "display" | "warm" | null | undefined;

/**
 * A block title: Anton for a short English title, Poppins 700 for a Dutch
 * heading. `size` picks the Anton step the block's design uses.
 */
export function BlockTitle({
    style,
    size = "display",
    as: Tag = "h2",
    id,
    className,
    children,
}: {
    style?: TitleStyle;
    size?: "display" | "display-l" | "display-m";
    as?: "h2" | "h3";
    id?: string;
    className?: string;
    children: React.ReactNode;
}) {
    const displayClass = {
        display: "type-b-display",
        "display-l": "type-b-display-l",
        "display-m": "type-b-display-m",
    }[size];

    return (
        <Tag
            id={id}
            className={cn(
                "m-0 text-tone-strong",
                style === "warm" ? "type-b-h2" : displayClass,
                className,
            )}
        >
            {children}
        </Tag>
    );
}

/**
 * The head row of a block (.b-head): eyebrow, title and an optional intro on
 * the left, links or carousel controls on the right. 60px above the content,
 * 32px on phones.
 */
export function BlockHead({
    eyebrow,
    title,
    titleStyle,
    titleSize,
    titleId,
    intro,
    aside,
    className,
    leftClassName,
}: {
    eyebrow?: React.ReactNode;
    title?: React.ReactNode;
    titleStyle?: TitleStyle;
    titleSize?: "display" | "display-l" | "display-m";
    titleId?: string;
    intro?: React.ReactNode;
    aside?: React.ReactNode;
    className?: string;
    leftClassName?: string;
}) {
    if (!eyebrow && !title && !intro && !aside) return null;

    return (
        <div
            className={cn(
                "mb-space-32 flex flex-wrap items-end justify-between gap-space-24 md:mb-space-60",
                className,
            )}
        >
            {(eyebrow || title || intro) && (
                <div
                    className={cn(
                        "flex max-w-[760px] flex-col items-start gap-space-16",
                        leftClassName,
                    )}
                >
                    {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                    {title && (
                        <BlockTitle
                            style={titleStyle}
                            size={titleSize}
                            id={titleId}
                        >
                            {title}
                        </BlockTitle>
                    )}
                    {intro}
                </div>
            )}
            {aside}
        </div>
    );
}

/** A photo frame (.b-photo): rounded, the dark glow behind, the image covering it. */
export function Photo({
    resource,
    ratio,
    className,
    sizes,
    priority,
    alt,
    imgClassName,
    children,
}: {
    resource?: MediaType | number | string | null;
    ratio?: "4/5" | "3/2" | "16/10" | "1/1" | "3/4" | "4/3" | "none";
    className?: string;
    sizes?: string;
    priority?: boolean;
    alt?: string;
    imgClassName?: string;
    children?: React.ReactNode;
}) {
    const ratioClass = {
        "4/5": "aspect-4/5",
        "3/2": "aspect-3/2",
        "16/10": "aspect-16/10",
        "1/1": "aspect-square",
        "3/4": "aspect-3/4",
        "4/3": "aspect-4/3",
        none: "",
    }[ratio ?? "none"];

    return (
        <div
            className={cn(
                "bg-photo-placeholder relative overflow-hidden rounded-card",
                ratioClass,
                className,
            )}
        >
            {resource && (
                <Media
                    fill
                    resource={resource}
                    htmlElement={null}
                    alt={alt}
                    priority={priority}
                    size={sizes ?? "(max-width: 768px) 100vw, 600px"}
                    pictureClassName="absolute inset-0"
                    imgClassName={cn("object-cover", imgClassName)}
                    videoClassName="absolute inset-0 h-full w-full object-cover"
                />
            )}
            {children}
        </div>
    );
}

/** The SPORTLAB wordmark on the dark glow, for a photo frame without a photo. */
export function PhotoWordmark() {
    return (
        <span
            aria-hidden="true"
            className="type-b-wordmark absolute inset-0 flex items-center justify-center text-line-panel"
        >
            SPORTLAB
        </span>
    );
}

import React from "react";

import { cn } from "@/utilities/ui";
import { MediaFrame } from "./MediaFrame";
import type { MemberImageInput } from "./memberImageSrc";
import { Card } from "./Page";
import { StatusTag } from "./StatusTag";

/** The muted line under an action or tag. */
export function ActionLine({ children }: { children: React.ReactNode }) {
    return <p className="m-0 type-app-meta text-text-muted">{children}</p>;
}

/**
 * DetailHead: the photo with the title, the facts and the one action that fits. Shared by
 * lessons, events and programs; each brings its own facts and action.
 */
export function DetailHead({
    image,
    wordmark,
    tag,
    eyebrow,
    title,
    children,
    action,
}: {
    image: MemberImageInput;
    /** The `SPORTLAB` wordmark on the fallback image: lessons only. */
    wordmark: boolean;
    tag: string;
    /** The date, above the title. */
    eyebrow: string;
    title: string;
    /** The facts. */
    children: React.ReactNode;
    /** Beside the facts, under them on phones; left out when there is nothing to do or say. */
    action?: React.ReactNode;
}) {
    return (
        <Card flush>
            <MediaFrame
                size="detail"
                image={image}
                wordmark={wordmark}
                tag={<StatusTag variant="on-photo">{tag}</StatusTag>}
                sizes="(max-width: 767px) 100vw, 1152px"
            >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="type-eyebrow text-sand uppercase">
                        {eyebrow}
                    </span>
                    <h1 className="m-0 break-words type-app-media-title text-white">
                        {title}
                    </h1>
                </div>
            </MediaFrame>
            <div className="flex flex-wrap gap-x-10 gap-y-6 p-space-28 max-md:gap-5 max-md:px-space-22 max-md:pt-5 max-md:pb-space-22">
                <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4 max-md:basis-full">
                    {children}
                </div>
                {action && (
                    <div
                        data-detail-action
                        tabIndex={-1}
                        className={cn(
                            "flex min-w-0 flex-[1_1_280px] flex-col gap-3 self-start rounded-card max-md:flex-[1_1_100%]",
                            "[&>div>button]:h-12",
                            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                        )}
                    >
                        {action}
                    </div>
                )}
            </div>
        </Card>
    );
}

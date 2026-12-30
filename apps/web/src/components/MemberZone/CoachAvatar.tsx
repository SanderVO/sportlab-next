import React from "react";

import { cn } from "@/utilities/ui";
import { MemberImage } from "./MemberImage";
import { memberImageSrc, type MemberImageInput } from "./memberImageSrc";

/**
 * A coach's 28px round avatar (`.app-coach .av`): the photo, or the coach's initial on `sand`
 * when there is no photo. The name sits next to it, so the image itself is decorative.
 */
export function CoachAvatar({
    image,
    initial,
    className,
}: {
    image?: MemberImageInput;
    /** The coach's initial, e.g. "J" for Jesse. */
    initial: string;
    className?: string;
}) {
    const hasPhoto = memberImageSrc(image) !== null;

    return (
        <span
            className={cn(
                "relative inline-flex size-7 flex-none items-center justify-center overflow-hidden rounded-full bg-sand text-ink type-app-initial",
                className,
            )}
        >
            {hasPhoto ? (
                <MemberImage
                    image={image}
                    width={28}
                    height={28}
                    wordmark={false}
                />
            ) : (
                initial
            )}
        </span>
    );
}

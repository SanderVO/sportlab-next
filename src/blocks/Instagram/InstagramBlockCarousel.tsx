import { hrefForLink } from "@/components/Header/hrefForLink";
import { Photo } from "@/components/site/Block";
import type { InstagramBlock as InstagramBlockProps } from "@/payload-types";
import { cn } from "@/utilities/ui";
import React from "react";

type Image = NonNullable<InstagramBlockProps["images"]>[number];

const Tile = ({ image, index }: { image: Image; index: number }) => {
    const alt =
        typeof image.media === "object" && image.media?.alt
            ? image.media.alt
            : `post ${index + 1}`;
    const href =
        image.enableLink && image.link ? hrefForLink(image.link) : undefined;

    const photo = (
        <Photo
            resource={image.media}
            alt=""
            ratio="1/1"
            sizes="(max-width: 768px) 33vw, 280px"
        />
    );

    if (!href) return <div>{photo}</div>;

    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label={`Instagram: ${alt}`}
            className="block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
            {photo}
        </a>
    );
};

/** The photo tiles: a grid of six, or (strip) a row that runs to the edge of the screen. */
export const InstagramBlockCarousel: React.FC<
    InstagramBlockProps & { strip?: boolean }
> = ({ images, strip, title }) => {
    const tiles = (images ?? []).map((image, index) => (
        <Tile key={image.id ?? index} image={image} index={index} />
    ));

    if (strip) {
        return (
            <div
                role="region"
                aria-label={`Instagram ${title}`}
                tabIndex={0}
                className={cn(
                    "grid auto-cols-[200px] grid-flow-col gap-space-16 overflow-x-auto [scrollbar-width:none] md:auto-cols-[280px] [&::-webkit-scrollbar]:hidden",
                    "pl-(--web-gutter) md:pl-[max(var(--space-32),calc((100%-var(--web-container))/2))]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                )}
            >
                {tiles}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-3 gap-space-8 md:grid-cols-6">
            {tiles}
        </div>
    );
};

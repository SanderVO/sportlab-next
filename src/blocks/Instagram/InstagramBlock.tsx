import RichText from "@/components/RichText";
import { BlockHead, Wrap } from "@/components/site/Block";
import type { InstagramBlock as InstagramBlockProps } from "@/payload-types";
import React from "react";
import { InstagramBlockCarousel } from "./InstagramBlockCarousel";

/**
 * The Instagram block ("Sportlab page blocks"): eyebrow, the handle in
 * display-l and the block's text (with its button), then square photo links.
 * Grid: a row of six (three per row on phones). Carousel: a strip that runs
 * from the container to the edge of the screen.
 */
export const InstagramBlock: React.FC<
    InstagramBlockProps & { panel?: boolean }
> = (props) => {
    const { eyebrow, title, content, type, panel } = props;

    const intro = content ? (
        <RichText
            data={content}
            enableProse={false}
            enableGutter={false}
            bodyClassName="type-b-small text-tone-body"
            className="max-w-[640px]"
        />
    ) : undefined;

    const head = (
        <BlockHead
            eyebrow={eyebrow}
            title={title}
            titleSize="display-l"
            intro={intro}
            leftClassName="max-w-[640px] [&_h2]:break-words"
        />
    );

    if (type === "carousel") {
        return (
            <>
                <Wrap panel={panel}>{head}</Wrap>
                <InstagramBlockCarousel {...props} strip />
            </>
        );
    }

    return (
        <Wrap panel={panel}>
            {head}
            <InstagramBlockCarousel {...props} />
        </Wrap>
    );
};

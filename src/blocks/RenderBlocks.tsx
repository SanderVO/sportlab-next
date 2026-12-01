import { CarouselBlock } from "@/blocks/Carousel/CarouselBlock";
import { ContentBlock, isBleedContent } from "@/blocks/Content/ContentBlock";
import { CycleTimelineBlock } from "@/blocks/CycleTimeline/CycleTimelineBlock";
import { EventTimelineBlock } from "@/blocks/EventTimeline/EventTimelineBlock";
import { FormBlock } from "@/blocks/Form/FormBlock";
import { InstagramBlock } from "@/blocks/Instagram/InstagramBlock";
import { MediaCarouselBlock } from "@/blocks/MediaCarousel/MediaCarouselBlock";
import { TeamBlock } from "@/blocks/Team/TeamBlock";
import {
    groundFor,
    toneClass,
    type BlockBackground,
    type Ground,
} from "@/components/site/tone";
import type { Page } from "@/payload-types";
import { cn } from "@/utilities/ui";
import React, { Fragment } from "react";
import { ColumnsBlock } from "./Columns/ColumnsBlock";

const blockComponents = {
    content: ContentBlock,
    carousel: CarouselBlock,
    team: TeamBlock,
    instagram: InstagramBlock,
    cycleTimeline: CycleTimelineBlock,
    eventTimeline: EventTimelineBlock,
    form: FormBlock,
    columns: ColumnsBlock,
    mediaCarousel: MediaCarouselBlock,
};

type Block = Page["layout"][0];

const isPanel = (block?: Block) =>
    Boolean(
        block &&
            "layoutWidth" in block &&
            (block as { layoutWidth?: string }).layoutWidth === "panel",
    );

/** The ground a block shows from the outside: a panel sits on the gray page. */
const outerGround = (block?: Block): Ground | null =>
    block
        ? isPanel(block)
            ? "page"
            : groundFor(block.backgroundColor as BlockBackground)
        : null;

/**
 * Every block is a section on its ground ("Sportlab page blocks"): 80px
 * top and bottom (60px on phones). Two blocks on the same ground share that
 * gap: the second has no top padding. A panel is the block as a rounded box
 * on the gray page ground.
 */
export const RenderBlocks: React.FC<{
    blocks: Page["layout"][0][];
}> = (props) => {
    const { blocks } = props;

    if (!blocks || !Array.isArray(blocks) || blocks.length === 0) {
        return null;
    }

    return (
        <Fragment>
            {blocks.map((block, index) => {
                const { blockType } = block;

                if (!blockType || !(blockType in blockComponents)) {
                    return null;
                }

                // Each block takes its own props; the shared ones are ground and panel.
                const Block = blockComponents[blockType] as unknown as React.ComponentType<
                    Record<string, unknown>
                >;
                const ground = groundFor(
                    block.backgroundColor as BlockBackground,
                );
                const panel = isPanel(block);
                const previous = blocks[index - 1];
                // A bleed photo has no padding of its own, so the next block keeps its top padding.
                const sharesGap =
                    outerGround(previous) === outerGround(block) &&
                    !isBleedContent(
                        (previous ?? {}) as Parameters<typeof isBleedContent>[0],
                    );

                const rendered = (
                    <Block
                        {...block}
                        ground={ground}
                        panel={panel}
                        disableInnerContainer
                    />
                );

                if (panel) {
                    return (
                        <section
                            key={block.id ?? index}
                            className={cn(
                                "tone-page px-space-8 py-space-60 md:px-space-16 md:py-space-80",
                                sharesGap && "pt-0! md:pt-0!",
                            )}
                        >
                            <div
                                className={cn(
                                    toneClass[ground],
                                    "mx-auto box-border max-w-[calc(var(--web-container)+2*var(--space-60))] rounded-card px-(--web-gutter) py-space-32 md:p-space-60",
                                )}
                            >
                                {rendered}
                            </div>
                        </section>
                    );
                }

                // A photo that runs to the edge has no section padding.
                const bleed = isBleedContent(
                    block as Parameters<typeof isBleedContent>[0],
                );

                return (
                    <section
                        key={block.id ?? index}
                        className={cn(
                            toneClass[ground],
                            !bleed && "py-space-60 md:py-space-80",
                            !bleed && sharesGap && "pt-0! md:pt-0!",
                        )}
                    >
                        {rendered}
                    </section>
                );
            })}
        </Fragment>
    );
};

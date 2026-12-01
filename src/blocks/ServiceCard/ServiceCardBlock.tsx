"use client";

import RichText from "@/components/RichText";
import { BlockTitle, Eyebrow, Photo } from "@/components/site/Block";
import {
    CarouselControls,
    CarouselTrack,
    SwipeHint,
    useSnapCarousel,
} from "@/components/site/SnapCarousel";
import { CMSLink } from "@/components/ui/Link";
import type { ServiceCardBlock as ServiceCardBlockProps } from "@/payload-types";
import { cn } from "@/utilities/ui";
import React, { useId } from "react";

const priceFormat = (price: number) =>
    new Intl.NumberFormat("nl-NL", {
        minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(price);

// A card on its own ground; "Wit" is the plain card of the block's ground.
const cardGround = {
    white: "bg-tone-card",
    beige: "tone-sand",
    black: "tone-dark",
} as const;

/**
 * The Service block inside Content ("Sportlab page blocks", Pricing): an
 * eyebrow and title with the arrows, then the cards three per view: a 3:2
 * photo, the text, and a price row with the period, the price and a button.
 */
export const ServiceCardBlock: React.FC<ServiceCardBlockProps> = (props) => {
    const { eyebrow, title, columns, footerText } = props;
    const trackId = useId();
    const total = columns?.length ?? 0;
    const { trackRef, state, page } = useSnapCarousel(total);

    if (!columns?.length) return null;

    return (
        <div className="not-first:mt-space-32">
            <div className="mb-space-32 flex flex-wrap items-end justify-between gap-space-24 md:mb-space-60">
                {(eyebrow || title) && (
                    <div className="flex max-w-[640px] flex-col items-start gap-space-16">
                        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                        {title && <BlockTitle style="warm">{title}</BlockTitle>}
                    </div>
                )}
                <div className="md:ml-auto">
                    <CarouselControls
                        state={state}
                        page={page}
                        total={total}
                        trackId={trackId}
                    />
                </div>
            </div>

            <CarouselTrack
                trackRef={trackRef}
                id={trackId}
                label={title || "Abonnementen en tarieven"}
                layout="three"
            >
                {columns.map((column, index) => (
                    <article
                        key={column.id ?? index}
                        className={cn(
                            "flex h-full flex-col gap-space-24 rounded-card p-3 pb-space-24",
                            cardGround[column.backgroundColor] ?? "bg-tone-card",
                        )}
                    >
                        <Photo
                            resource={column.image}
                            ratio="3/2"
                            sizes="(max-width: 768px) 86vw, 380px"
                        />

                        {column.content && (
                            <div className="flex flex-col items-start gap-space-16 px-3">
                                <RichText
                                    data={column.content}
                                    enableProse={false}
                                    enableGutter={false}
                                    bodyClassName="type-b-small text-tone-body"
                                    scale="card"
                                />
                            </div>
                        )}

                        <div className="mt-auto flex flex-wrap items-end justify-between gap-space-16 border-t border-tone-line px-3 pt-space-24">
                            <div className="flex flex-col gap-1">
                                {column.priceType && (
                                    <span className="type-b-eb text-tone-eyebrow">
                                        {column.priceType}
                                    </span>
                                )}
                                {column.price != null && (
                                    <span className="type-b-price text-tone-strong">
                                        € {priceFormat(column.price)}
                                    </span>
                                )}
                            </div>

                            {column.link && (
                                <CMSLink {...column.link} variant="secondary" />
                            )}
                        </div>
                    </article>
                ))}
            </CarouselTrack>
            <SwipeHint count={total} noun="abonnementen" />

            {footerText && (
                <p className="type-b-small m-0 mt-space-24 text-tone-muted">
                    {footerText}
                </p>
            )}
        </div>
    );
};

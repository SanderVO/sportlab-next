"use client";

import { Media } from "@/components/Media";
import { BlockTitle, Eyebrow } from "@/components/site/Block";
import { SnapCarousel } from "@/components/site/SnapCarousel";
import { CMSLink } from "@/components/ui/Link";
import type { CarouselBlock as CarouselBlockProps } from "@/payload-types";
import React from "react";

// Reviews longer than this are clamped and link to the full text on Google.
const LONG_REVIEW = 280;

const initialsOf = (name: string) =>
    name
        .split(/\s|&/)
        .filter(Boolean)
        .map((part) => part[0])
        .filter((letter) => /\p{L}/u.test(letter))
        .slice(0, 2)
        .join("")
        .toUpperCase();

export const CarouselBlockClient: React.FC<CarouselBlockProps> = (props) => {
    const { carouselItems, title, subtitle, titleStyle, enableLink, link } =
        props;

    if (!carouselItems?.length) return null;

    return (
        <SnapCarousel
            label={title || "Reviews"}
            layout="three"
            noun="reviews"
            head={
                <>
                    {subtitle && <Eyebrow>{subtitle}</Eyebrow>}
                    <BlockTitle style={titleStyle}>{title}</BlockTitle>
                </>
            }
            aside={
                enableLink && link ? (
                    <CMSLink {...link} variant="link" />
                ) : undefined
            }
        >
            {carouselItems.map((item, index) => {
                const isLong = item.text.length > LONG_REVIEW;

                return (
                    <figure
                        key={item.id || index}
                        className="m-0 flex flex-col gap-space-16 rounded-card bg-tone-card p-space-28"
                    >
                        <div
                            aria-hidden="true"
                            className="type-b-qmark h-8 overflow-hidden text-tone-strong"
                        >
                            “
                        </div>

                        <blockquote className="type-b-small m-0 grow text-tone-body">
                            <p
                                className={
                                    isLong
                                        ? "m-0 line-clamp-7 whitespace-pre-line"
                                        : "m-0 whitespace-pre-line"
                                }
                            >
                                {item.text}
                            </p>
                        </blockquote>

                        <figcaption className="flex items-center gap-space-16 border-t border-tone-line pt-space-16">
                            <span
                                aria-hidden="true"
                                className="inline-flex size-11 flex-none items-center justify-center overflow-hidden rounded-full bg-tone-secondary type-b-initials text-tone-on-secondary"
                            >
                                {item.media && typeof item.media === "object" ? (
                                    <Media
                                        resource={item.media}
                                        htmlElement={null}
                                        alt=""
                                        size="44px"
                                        imgWidth={44}
                                        imgHeight={44}
                                        pictureClassName="relative size-11"
                                        imgClassName="size-11 object-cover"
                                    />
                                ) : (
                                    initialsOf(item.name)
                                )}
                            </span>

                            <span className="flex flex-col">
                                <b className="type-b-who text-tone-strong">
                                    {item.name}
                                </b>

                                {item.google_url && (
                                    <a
                                        href={item.google_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="type-b-meta font-semibold text-tone-strong underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                                    >
                                        {isLong
                                            ? "Lees verder op Google"
                                            : "Bekijk op Google"}
                                    </a>
                                )}
                            </span>
                        </figcaption>
                    </figure>
                );
            })}
        </SnapCarousel>
    );
};

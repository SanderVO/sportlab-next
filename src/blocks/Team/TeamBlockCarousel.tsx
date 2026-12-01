"use client";

import { BlockTitle, Eyebrow } from "@/components/site/Block";
import { SnapCarousel } from "@/components/site/SnapCarousel";
import type { User } from "@/payload-types";
import React from "react";
import { TeamBlockCarouselItem } from "./TeamBlockCarouselItem";

// Only the fields the cards render; the server query selects exactly these.
export type TeamMember = Pick<
    User,
    "id" | "name" | "slug" | "subtitle" | "about" | "avatar"
>;

interface Props {
    eyebrow?: string | null;
    title: string;
    titleStyle?: "display" | "warm" | null;
    description?: string | null;
    type: string;
    users: TeamMember[];
    /** The block's optional link ("Leer het team kennen →"). */
    link?: React.ReactNode;
}

/**
 * The Team block ("Sportlab page blocks"): eyebrow and title, the
 * description, link and arrows beside it, then the coaches. Carousel: 4 per
 * view with 4:5 photos. Grid: 6 per row with 3:4 photos.
 */
export const TeamBlockCarousel: React.FC<Props> = ({
    eyebrow,
    title,
    titleStyle,
    description,
    type,
    users,
    link,
}: Props) => {
    const carousel = type === "carousel";
    const head = (
        <>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <BlockTitle style={titleStyle}>{title}</BlockTitle>
        </>
    );
    const aside =
        description || link ? (
            <>
                {description && (
                    <p className="type-b-small m-0 text-tone-body">
                        {description}
                    </p>
                )}
                {link}
            </>
        ) : undefined;

    const cards = users.map((user) => (
        <TeamBlockCarouselItem key={user.id} user={user} compact={!carousel} />
    ));

    if (carousel) {
        return (
            <SnapCarousel
                label={`${title}: het team van Sportlab`}
                layout="four"
                noun="coaches"
                head={head}
                aside={aside}
                asideAlign="start"
            >
                {cards}
            </SnapCarousel>
        );
    }

    return (
        <>
            <div className="mb-space-32 flex flex-wrap items-end justify-between gap-space-24 md:mb-space-60">
                <div className="flex max-w-[760px] flex-col items-start gap-space-16">
                    {head}
                </div>
                {aside && (
                    <div className="flex max-w-[380px] flex-col items-start gap-space-16">
                        {aside}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-2 gap-space-16 md:grid-cols-3 lg:grid-cols-6">
                {cards}
            </div>
        </>
    );
};

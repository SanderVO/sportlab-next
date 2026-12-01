"use client";

import { cn } from "@/utilities/ui";
import React, { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * The carousel of the page blocks (reviews, team, media, services): a
 * scroll-snap track that never auto-advances. On desktop: two 44px outline
 * arrows and a counter that counts whole cards ("1–3 van 6"). On phones the
 * arrows and counter go, the track becomes a swipe strip with the next card
 * peeking out, and an eyebrow says "Veeg voor meer · 6 reviews".
 *
 * - `three`: 3 per view, 2 below lg, 86% on phones (gap 28, 16 on phones).
 * - `four`: 4 per view, 3 below lg, 62% on phones (gap 16).
 */
type Layout = "three" | "four";

const trackLayout: Record<Layout, string> = {
    three: "[--gap:var(--space-16)] *:basis-[86%] md:[--gap:var(--space-28)] md:*:basis-[calc((100%-var(--gap))/2)] lg:*:basis-[calc((100%-2*var(--gap))/3)]",
    four: "[--gap:var(--space-16)] *:basis-[62%] md:*:basis-[calc((100%-2*var(--gap))/3)] lg:*:basis-[calc((100%-3*var(--gap))/4)]",
};

export function useSnapCarousel(total: number) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [state, setState] = useState({
        first: 0,
        last: Math.min(1, total),
        atStart: true,
        atEnd: total <= 1,
    });

    const measure = useCallback(() => {
        const track = trackRef.current;
        const firstCard = track?.children[0] as HTMLElement | undefined;

        if (!track || !firstCard) return null;

        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const step = firstCard.getBoundingClientRect().width + gap;
        const perPage = Math.max(
            1,
            Math.round((track.clientWidth + gap) / step),
        );

        return { track, step, perPage };
    }, []);

    const sync = useCallback(() => {
        const m = measure();

        if (!m) return;

        const { track, step, perPage } = m;
        const first = Math.min(
            Math.round(track.scrollLeft / step),
            Math.max(0, total - perPage),
        );

        setState({
            first,
            last: Math.min(first + perPage, total),
            atStart: track.scrollLeft <= 2,
            atEnd:
                track.scrollLeft + track.clientWidth >= track.scrollWidth - 2,
        });
    }, [measure, total]);

    useEffect(() => {
        const track = trackRef.current;

        if (!track) return;

        let frame = 0;
        const onScroll = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(sync);
        };

        sync();
        track.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", sync);

        return () => {
            cancelAnimationFrame(frame);
            track.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", sync);
        };
    }, [sync]);

    const page = (direction: -1 | 1) => {
        const m = measure();

        if (!m) return;

        m.track.scrollBy({ left: direction * m.step * m.perPage });
    };

    return { trackRef, state, page };
}

const arrowClass =
    "inline-flex size-11 cursor-pointer items-center justify-center rounded-pill border-[1.5px] border-tone-strong bg-transparent p-0 font-sans text-lg leading-none font-semibold text-tone-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-default disabled:border-tone-line disabled:text-tone-muted";

/** The counter and the two arrows (.b-ctrl). Hidden on phones. */
export function CarouselControls({
    state,
    page,
    total,
    trackId,
    labels = ["Vorige", "Volgende"],
}: {
    state: ReturnType<typeof useSnapCarousel>["state"];
    page: (direction: -1 | 1) => void;
    total: number;
    trackId: string;
    labels?: [string, string];
}) {
    const { first, last, atStart, atEnd } = state;

    if (atStart && atEnd) return null;

    const counter =
        last > first + 1
            ? `${first + 1}–${last} van ${total}`
            : `${first + 1} van ${total}`;

    return (
        <div className="hidden items-center gap-space-8 md:flex">
            <span
                className="type-b-eb mr-space-8 text-tone-eyebrow"
                aria-live="polite"
            >
                {counter}
            </span>
            <button
                type="button"
                className={arrowClass}
                onClick={() => page(-1)}
                disabled={atStart}
                aria-controls={trackId}
                aria-label={labels[0]}
            >
                ←
            </button>
            <button
                type="button"
                className={arrowClass}
                onClick={() => page(1)}
                disabled={atEnd}
                aria-controls={trackId}
                aria-label={labels[1]}
            >
                →
            </button>
        </div>
    );
}

/** The scroll-snap track (.b-track). */
export function CarouselTrack({
    trackRef,
    id,
    label,
    layout,
    className,
    children,
}: {
    trackRef: React.RefObject<HTMLDivElement | null>;
    id: string;
    label: string;
    layout: Layout;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <div
            ref={trackRef}
            id={id}
            tabIndex={0}
            role="region"
            aria-roledescription="carrousel"
            aria-label={label}
            className={cn(
                "-mr-(--web-gutter) flex snap-x snap-mandatory gap-(--gap) overflow-x-auto overscroll-x-contain scroll-smooth pr-(--web-gutter) [scrollbar-width:none] motion-reduce:scroll-auto md:mr-0 md:pr-0 [&::-webkit-scrollbar]:hidden",
                "rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring",
                "*:min-w-0 *:shrink-0 *:grow-0 *:snap-start",
                trackLayout[layout],
                className,
            )}
        >
            {children}
        </div>
    );
}

/** "Veeg voor meer · 6 reviews", only on phones. */
export function SwipeHint({ count, noun }: { count: number; noun: string }) {
    if (count < 2) return null;

    return (
        <p className="type-b-eb m-0 mt-space-16 text-tone-eyebrow md:hidden">
            Veeg voor meer · {count} {noun}
        </p>
    );
}

/** A carousel with the controls under `aside` on the right of the head. */
export function SnapCarousel({
    label,
    layout,
    head,
    aside,
    noun,
    asideAlign = "end",
    children,
    className,
}: {
    label: string;
    layout: Layout;
    /** The left side of the block head (eyebrow, title). */
    head?: React.ReactNode;
    /** Content above the controls on the right (a line of text, a link). */
    aside?: React.ReactNode;
    /** What the cards are, for the phone hint ("reviews", "coaches"). */
    noun: string;
    /** "end" lines the right column up on the right (reviews); "start" on the left (team). */
    asideAlign?: "end" | "start";
    children: React.ReactNode;
    className?: string;
}) {
    const items = React.Children.toArray(children);
    const total = items.length;
    const trackId = useId();
    const { trackRef, state, page } = useSnapCarousel(total);

    const controls = (
        <CarouselControls
            state={state}
            page={page}
            total={total}
            trackId={trackId}
        />
    );

    return (
        <div className={className}>
            <div className="mb-space-32 flex flex-wrap items-end justify-between gap-space-24 md:mb-space-60">
                {head && (
                    <div className="flex max-w-[760px] flex-col items-start gap-space-16">
                        {head}
                    </div>
                )}

                <div
                    className={cn(
                        "flex max-w-[380px] flex-col items-start gap-space-16",
                        asideAlign === "end" && "md:ml-auto md:items-end",
                    )}
                >
                    {aside}
                    {controls}
                </div>
            </div>

            <CarouselTrack
                trackRef={trackRef}
                id={trackId}
                label={label}
                layout={layout}
            >
                {items}
            </CarouselTrack>

            <SwipeHint count={total} noun={noun} />
        </div>
    );
}

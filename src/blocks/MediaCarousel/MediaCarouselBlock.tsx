"use client";

import { Media } from "@/components/Media";
import { BlockTitle, Eyebrow, Photo, Wrap } from "@/components/site/Block";
import {
    CarouselControls,
    CarouselTrack,
    SwipeHint,
    useSnapCarousel,
} from "@/components/site/SnapCarousel";
import { buttonClasses } from "@/components/ui/Button";
import type {
    MediaCarouselBlock as MediaCarouselBlockProps,
    Media as MediaType,
} from "@/payload-types";
import { cn } from "@/utilities/ui";
import React, { useEffect, useId, useRef, useState } from "react";

/**
 * The Media carousel block ("Sportlab page blocks"): eyebrow and title with
 * the gallery's arrows on the right; the main photo or video (16:10) beside
 * an optional quote card; then the gallery, four per row, as a swipe strip on
 * phones. A video starts only when someone presses "Video afspelen".
 */
export const MediaCarouselBlock: React.FC<
    MediaCarouselBlockProps & { panel?: boolean }
> = (props) => {
    const {
        eyebrow,
        title,
        titleStyle,
        mainMedia,
        galleryImages,
        quote,
        panel,
    } = props;
    const [activeModalImage, setActiveModalImage] = useState<
        number | MediaType | null
    >(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const trackId = useId();
    const total = galleryImages?.length ?? 0;
    const { trackRef, state, page } = useSnapCarousel(total);

    useEffect(() => {
        if (!activeModalImage) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setActiveModalImage(null);
            }
        };

        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", handleKeyDown);
        closeRef.current?.focus();

        return () => {
            document.body.style.overflow = originalOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [activeModalImage]);

    const hasQuote = Boolean(quote?.text);

    return (
        <Wrap panel={panel}>
            <div className="mb-space-32 flex flex-wrap items-end justify-between gap-space-24 md:mb-space-60">
                <div className="flex max-w-[760px] flex-col items-start gap-space-16">
                    {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                    <BlockTitle style={titleStyle} size="display-l">
                        {title}
                    </BlockTitle>
                </div>
                <CarouselControls
                    state={state}
                    page={page}
                    total={total}
                    trackId={trackId}
                    labels={["Vorige foto's", "Volgende foto's"]}
                />
            </div>

            <div
                className={cn(
                    "grid grid-cols-1 items-stretch gap-space-32 md:gap-space-28",
                    hasQuote && "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
                )}
            >
                {mainMedia && <MainMedia media={mainMedia} />}

                {hasQuote && (
                    <figure className="m-0 flex flex-col justify-between gap-space-24 rounded-card bg-tone-card p-space-32">
                        <div
                            aria-hidden="true"
                            className="type-b-qmark h-8 overflow-hidden text-tone-strong"
                        >
                            “
                        </div>
                        <blockquote className="type-b-quote m-0 grow text-tone-strong">
                            {quote?.text}
                        </blockquote>
                        {quote?.author && (
                            <figcaption className="type-b-eb text-tone-eyebrow">
                                {quote.author}
                            </figcaption>
                        )}
                    </figure>
                )}
            </div>

            {galleryImages && galleryImages.length > 0 && (
                <>
                    <CarouselTrack
                        trackRef={trackRef}
                        id={trackId}
                        label={`${title}: foto's`}
                        layout="four"
                        className="mt-space-28"
                    >
                        {galleryImages.map((item, index) => (
                            <figure
                                key={item.id || `gallery-image-${index}`}
                                className="m-0 flex flex-col gap-space-8"
                            >
                                <button
                                    type="button"
                                    className="block w-full cursor-zoom-in rounded-card p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                                    aria-label={`Open afbeelding ${index + 1} in groot formaat`}
                                    onClick={() =>
                                        setActiveModalImage(item.media ?? null)
                                    }
                                >
                                    <Photo
                                        resource={item.media}
                                        ratio="4/3"
                                        sizes="(max-width: 768px) 62vw, (max-width: 1024px) 33vw, 290px"
                                    />
                                </button>

                                {item.caption && (
                                    <figcaption className="type-b-small text-tone-muted">
                                        {item.caption}
                                    </figcaption>
                                )}
                            </figure>
                        ))}
                    </CarouselTrack>
                    <SwipeHint count={total} noun="foto's" />
                </>
            )}

            {activeModalImage && (
                <div
                    className="fixed inset-0 z-100 flex items-center justify-center bg-ink/90 p-4 md:p-8"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Vergrote afbeelding"
                    onClick={() => setActiveModalImage(null)}
                >
                    <div
                        className="relative w-full max-w-6xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            ref={closeRef}
                            type="button"
                            className={buttonClasses(
                                "ghostDark",
                                "md",
                                "absolute top-3 right-3 z-10 bg-ink/60",
                            )}
                            onClick={() => setActiveModalImage(null)}
                        >
                            Sluiten
                        </button>

                        <Media
                            resource={activeModalImage}
                            htmlElement={null}
                            pictureClassName="relative block max-h-[85vh] w-full overflow-hidden rounded-card"
                            imgClassName="max-h-[85vh] w-full object-contain"
                            size="100vw"
                            imgWidth={2000}
                            imgHeight={1333}
                        />
                    </div>
                </div>
            )}
        </Wrap>
    );
};

/** The main photo, or a video that plays inline after "Video afspelen". */
function MainMedia({ media }: { media: number | MediaType }) {
    const [playing, setPlaying] = useState(false);
    const isVideo =
        typeof media === "object" && media.mimeType?.includes("video");

    if (!isVideo || typeof media !== "object") {
        return (
            <Photo
                resource={media}
                ratio="16/10"
                sizes="(max-width: 768px) 100vw, 800px"
            />
        );
    }

    if (playing && media.url) {
        return (
            <div className="relative aspect-16/10 overflow-hidden rounded-card bg-ink">
                <video
                    className="absolute inset-0 h-full w-full object-cover"
                    src={media.url}
                    controls
                    autoPlay
                    playsInline
                />
            </div>
        );
    }

    const poster =
        typeof media.poster === "object" && media.poster
            ? media.poster
            : media.thumbnailURL;

    return (
        <Photo
            resource={poster}
            ratio="16/10"
            sizes="(max-width: 768px) 100vw, 800px"
        >
            <button
                type="button"
                className={buttonClasses(
                    "sand",
                    "md",
                    "absolute bottom-space-24 left-space-24",
                )}
                onClick={() => setPlaying(true)}
            >
                <span aria-hidden="true">{"\u25B6\uFE0E"}</span>
                Video afspelen
            </button>
        </Photo>
    );
}

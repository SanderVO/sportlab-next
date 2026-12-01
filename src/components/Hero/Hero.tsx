import { Media } from "@/components/Media";
import RichText from "@/components/RichText";
import { CMSLink } from "@/components/ui/Link";
import type { Page } from "@/payload-types";
import { cn } from "@/utilities/ui";
import React from "react";

/**
 * The Hero block ("Sportlab page blocks"): full bleed, a photo or a muted
 * looping video, and one message on the header's container: the campaign
 * line in Anton, one sentence and at most two buttons (the orange action
 * first, an outline second). Left: bottom left, with a side scrim over a
 * photo. Center: centered on the hero.
 */
export const Hero: React.FC<Page["hero"]> = (props) => {
    const { media, text, contentPosition, links } = props;
    const isCentered = contentPosition === "center";
    const isVideo =
        typeof media === "object" && media?.mimeType?.includes("video");

    return (
        <section
            className={cn(
                "tone-dark relative flex min-h-[700px] flex-col overflow-hidden bg-ink! bg-none! text-white md:min-h-[820px]",
                isCentered ? "justify-center" : "justify-end",
            )}
        >
            <Media
                fill
                resource={media}
                htmlElement={null}
                pictureClassName="absolute inset-0 h-full w-full overflow-hidden"
                imgClassName="object-cover"
                videoClassName="absolute inset-0 h-full w-full object-cover"
                videoToggleClassName="top-[calc(88px+var(--space-16))] right-(--web-gutter) md:top-auto md:bottom-space-80 md:right-[max(var(--space-32),calc((100%-var(--web-container))/2+var(--space-32)))]"
                priority={true}
            />

            <div
                aria-hidden="true"
                className={cn(
                    "pointer-events-none absolute inset-0",
                    !isCentered && !isVideo
                        ? "bg-hero-scrim-side"
                        : "bg-hero-scrim-video",
                )}
            />

            <div
                className={cn(
                    "relative z-1 mx-auto box-border flex w-full max-w-(--web-container) flex-col gap-space-24 px-(--web-gutter) pt-[calc(88px+var(--space-16))] pb-space-32 md:px-space-32 md:pt-[calc(88px+var(--space-32))] md:pb-space-80",
                    isCentered
                        ? "items-center text-center md:max-w-[calc(var(--web-container)+2*var(--space-32))]"
                        : "items-start md:max-w-[calc(var(--web-container)+2*var(--space-32))]",
                )}
            >
                {text && (
                    <RichText
                        data={text}
                        enableGutter={false}
                        enableProse={false}
                        allowH1
                        scale="hero"
                        bodyClassName="type-b-lead text-text-on-panel-muted"
                        className={cn(
                            "max-w-[760px] [&>*+*]:mt-space-24! [&>p]:max-w-[620px]",
                            isCentered && "[&>p]:mx-auto",
                        )}
                    />
                )}

                {links && links.length > 0 && (
                    <div className="mt-space-8 flex w-full flex-col items-stretch gap-space-16 md:w-auto md:flex-row md:flex-wrap md:items-center">
                        {links.map(({ link, id }, index) => (
                            <CMSLink
                                key={id ?? index}
                                {...link}
                                variant={index === 0 ? "cta" : "ghostDark"}
                                className="justify-center"
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};

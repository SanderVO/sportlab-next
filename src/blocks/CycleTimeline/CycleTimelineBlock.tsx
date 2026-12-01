import RichText from "@/components/RichText";
import { BlockTitle, Eyebrow, Photo, Wrap } from "@/components/site/Block";
import type { CycleTimelineBlock as CycleTimelineBlockProps } from "@/payload-types";
import { cn } from "@/utilities/ui";
import React from "react";

type Stage = CycleTimelineBlockProps["stages"][number];

/** "Week 3–6" → 4 weeks, "Week 9" → 1. Falls back to 1 when there is no number. */
const weeksIn = (label: string) => {
    const numbers = label.match(/\d+/g)?.map(Number) ?? [];

    if (numbers.length >= 2) {
        return Math.max(1, numbers[numbers.length - 1] - numbers[0] + 1);
    }

    return 1;
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * The phase that runs today: weeks since the start date, wrapped around the
 * cycle's length, matched to each phase's weeks. Null without a start date or
 * before it.
 */
const currentPhase = (startDate: string | null | undefined, weeks: number[]) => {
    if (!startDate || weeks.length === 0) return null;

    const start = new Date(startDate);
    if (Number.isNaN(start.getTime())) return null;

    const days = Math.floor((Date.now() - start.getTime()) / DAY);
    if (days < 0) return null;

    const total = weeks.reduce((sum, n) => sum + n, 0);
    let week = Math.floor(days / 7) % total;

    for (let index = 0; index < weeks.length; index++) {
        if (week < weeks[index]) return index;
        week -= weeks[index];
    }

    return null;
};

/**
 * The Cycle timeline block ("Sportlab page blocks"): eyebrow and title with
 * the lead beside it, then the phases, then the footer line with its button.
 * Without photos the phases share one bar, each as wide as its weeks (a list
 * on phones); with photos each phase is a card. Never auto-advances. With a
 * start date the current phase is highlighted: a full bar, or "Nu" in the card.
 */
export const CycleTimelineBlock: React.FC<
    CycleTimelineBlockProps & { panel?: boolean }
> = (props) => {
    const {
        eyebrow,
        title,
        titleStyle,
        subtitle,
        stages,
        showImages,
        startDate,
        footerText,
        footerContent,
        panel,
    } = props;

    const weeks = stages?.map((stage) => weeksIn(stage.weekLabel)) ?? [];
    const totalWeeks = weeks.reduce((sum, n) => sum + n, 0) || 1;
    const now = currentPhase(startDate, weeks);

    return (
        <Wrap panel={panel}>
            <div className="mb-space-32 grid grid-cols-1 items-end gap-space-24 md:mb-space-60 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-space-60">
                <div className="flex flex-col items-start gap-space-16">
                    {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                    <BlockTitle style={titleStyle} size="display-l">
                        {title}
                    </BlockTitle>
                </div>

                {subtitle && (
                    <p className="type-b-lead m-0 text-tone-body">{subtitle}</p>
                )}
            </div>

            {stages && stages.length > 0 && showImages && (
                <ol
                    aria-label="De cyclus in fases"
                    className="m-0 grid list-none grid-cols-1 gap-space-16 p-0 md:grid-cols-2 lg:grid-cols-5"
                >
                    {stages.map((stage: Stage, index) => (
                        <li
                            key={stage.id || `${stage.weekLabel}-${index}`}
                            aria-current={index === now ? "step" : undefined}
                            className="flex flex-row items-center gap-space-16 rounded-card bg-tone-card p-3 md:flex-col md:items-stretch md:pb-space-24"
                        >
                            <Photo
                                resource={stage.image}
                                ratio="4/3"
                                className="max-md:aspect-square max-md:w-24 max-md:flex-none"
                                sizes="(max-width: 768px) 96px, (max-width: 1024px) 50vw, 230px"
                            />
                            <div className="flex min-w-0 flex-col gap-space-8 md:px-3">
                                <span className="type-b-eb text-tone-eyebrow">
                                    {index === now && (
                                        <span className="text-tone-strong">
                                            Nu ·{" "}
                                        </span>
                                    )}
                                    {stage.weekLabel}
                                </span>
                                <b className="type-b-display-s font-normal text-tone-strong">
                                    {stage.phaseTitle}
                                </b>
                                {stage.description && (
                                    <span className="type-b-small text-tone-muted">
                                        {stage.description}
                                    </span>
                                )}
                            </div>
                        </li>
                    ))}
                </ol>
            )}

            {stages && stages.length > 0 && !showImages && (
                <ol
                    aria-label="De cyclus in fases"
                    className="m-0 grid list-none grid-cols-1 gap-0 p-0 md:grid-cols-5 md:gap-space-8 lg:grid-cols-(--weeks)"
                    style={
                        {
                            "--weeks": `repeat(${totalWeeks}, minmax(0, 1fr))`,
                        } as React.CSSProperties
                    }
                >
                    {stages.map((stage: Stage, index) => (
                        <li
                            key={stage.id || `${stage.weekLabel}-${index}`}
                            aria-current={index === now ? "step" : undefined}
                            className="grid min-w-0 grid-cols-[10px_112px_minmax(0,1fr)] gap-x-space-16 gap-y-1 pb-space-16 md:flex md:flex-col md:gap-space-8 md:pr-space-16 md:pb-0 lg:col-span-(--span)"
                            style={
                                {
                                    "--span": `span ${weeks[index]} / span ${weeks[index]}`,
                                } as React.CSSProperties
                            }
                        >
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "row-span-2 min-h-12 w-2.5 rounded-pill md:mb-space-8 md:h-2.5 md:min-h-0 md:w-auto",
                                    index === now
                                        ? "bg-tone-strong in-[.tone-dark]:bg-sand"
                                        : "bg-tone-line in-[.tone-dark]:bg-sand/28",
                                )}
                            />
                            <span className="type-b-eb row-span-2 pt-1 text-tone-eyebrow md:pt-0">
                                {stage.weekLabel}
                                {index === now && (
                                    <span className="sr-only"> (nu bezig)</span>
                                )}
                            </span>
                            <b className="type-b-display-s font-normal text-tone-strong">
                                {stage.phaseTitle}
                            </b>
                            {stage.description && (
                                <span className="type-b-small col-start-3 text-tone-muted">
                                    {stage.description}
                                </span>
                            )}
                        </li>
                    ))}
                </ol>
            )}

            {(footerText || footerContent) && (
                <div className="mt-space-32 flex flex-wrap items-center justify-between gap-space-24 border-t border-tone-line pt-space-24 md:mt-space-60 md:pt-space-32">
                    {footerText && (
                        <p className="type-b-body m-0 font-semibold text-tone-strong">
                            {footerText}
                        </p>
                    )}
                    {footerContent && (
                        <RichText
                            data={footerContent}
                            enableGutter={false}
                            enableProse={false}
                            className={cn(
                                "max-md:w-full max-md:[&_a]:w-full",
                                !footerText && "md:ml-auto",
                            )}
                        />
                    )}
                </div>
            )}
        </Wrap>
    );
};

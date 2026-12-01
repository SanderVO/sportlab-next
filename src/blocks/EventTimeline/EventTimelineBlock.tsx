import { BlockHead, Photo, PhotoWordmark, Wrap } from "@/components/site/Block";
import type {
    Event,
    EventTimelineBlock as EventTimelineBlockProps,
} from "@/payload-types";
import { cn } from "@/utilities/ui";
import configPromise from "@payload-config";
import { getPayload } from "payload";
import React from "react";
import { UpcomingOnly } from "./UpcomingOnly";

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("nl-NL", {
        timeZone: "Europe/Amsterdam",
        ...options,
    });

const dayFormat = dateFormat({ day: "2-digit" });
const monthFormat = dateFormat({ month: "long" });
const weekdayFormat = dateFormat({ weekday: "short" });
const timeFormat = dateFormat({
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

const eventTypeLabels: Record<Event["eventType"], string> = {
    running: "Hardlopen",
    hyrox: "Hyrox",
    special: "Special",
};

/**
 * The Event timeline block ("Sportlab page blocks", DS EventTimeline on every
 * ground): eyebrow, title and lead, then the upcoming events on one line
 * with the date on the left and photos stepping between two lanes.
 */
export const EventTimelineBlock: React.FC<
    EventTimelineBlockProps & { panel?: boolean }
> = async ({ backgroundColor, eyebrow, title, titleStyle, subtitle, panel }) => {
    const payload = await getPayload({ config: configPromise });
    const now = new Date().toISOString();

    const { docs: events } = await payload.find({
        collection: "events",
        depth: 1,
        pagination: false,
        sort: "startsAt",
        where: {
            or: [
                { startsAt: { greater_than_equal: now } },
                { endsAt: { greater_than_equal: now } },
            ],
        },
        select: {
            title: true,
            description: true,
            eventType: true,
            bannerImage: true,
            startsAt: true,
            endsAt: true,
        },
    });

    const isDark = backgroundColor === "backgroundDark";
    // One continuous line: the strong colour on light grounds, sand on dark.
    const rule = isDark ? "bg-sand" : "bg-tone-strong";

    return (
        <Wrap panel={panel}>
            <BlockHead
                eyebrow={eyebrow}
                title={title}
                titleStyle={titleStyle}
                intro={
                    subtitle ? (
                        <p className="type-b-lead m-0 text-tone-body">
                            {subtitle}
                        </p>
                    ) : undefined
                }
            />

            <ol className="peer m-0 list-none p-0">
                {events.map((event, index) => {
                    const start = new Date(event.startsAt);

                    return (
                        <UpcomingOnly
                            key={event.id}
                            until={event.endsAt ?? event.startsAt}
                        >
                            <li className="relative pb-12 pl-5 md:grid md:min-h-[200px] md:grid-cols-[133px_minmax(0,1fr)_200px] md:pb-0 md:pl-0 lg:min-h-[256px] lg:grid-cols-[133px_minmax(0,1fr)_256px_256px]">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "absolute inset-y-0 left-0 w-px md:left-[132px]",
                                        rule,
                                    )}
                                />
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "absolute top-3.5 -left-1 size-[9px] rounded-pill md:top-9 md:left-[128px]",
                                        rule,
                                    )}
                                />

                                <time
                                    dateTime={event.startsAt}
                                    className="flex items-center gap-3 text-tone-strong md:block md:pt-space-24"
                                >
                                    <span className="type-b-display-l block">
                                        {dayFormat.format(start)}
                                    </span>
                                    <span className="block md:mt-3">
                                        <span className="type-b-eb block">
                                            {monthFormat.format(start)}
                                        </span>
                                        <span className="type-b-small block text-tone-muted">
                                            {weekdayFormat.format(start)} ·{" "}
                                            {timeFormat.format(start)}
                                        </span>
                                    </span>
                                </time>

                                <Photo
                                    resource={event.bannerImage}
                                    className={cn(
                                        "mt-space-16 aspect-16/10 md:row-start-1 md:mt-0 md:aspect-auto md:col-start-3",
                                        index % 2 === 0
                                            ? "lg:col-start-4"
                                            : "lg:col-start-3",
                                    )}
                                    sizes="(min-width: 1024px) 256px, (min-width: 768px) 200px, 100vw"
                                >
                                    {!event.bannerImage && <PhotoWordmark />}
                                </Photo>

                                <div className="pt-space-16 md:col-start-2 md:row-start-1 md:px-space-28 md:py-space-24">
                                    <h3 className="type-b-h3 md:type-b-h2 m-0 text-tone-strong">
                                        {event.title}
                                    </h3>
                                    {event.description && (
                                        <p className="type-b-small mt-space-8 mb-0 whitespace-pre-line text-tone-body">
                                            {event.description}
                                        </p>
                                    )}
                                    <span className="type-b-tag mt-3 inline-block rounded-pill border border-tone-line px-3 py-[5px] text-tone-body">
                                        {eventTypeLabels[event.eventType]}
                                    </span>
                                </div>
                            </li>
                        </UpcomingOnly>
                    );
                })}
            </ol>

            <div className="hidden flex-col gap-1 rounded-card bg-tone-card p-space-32 peer-empty:flex">
                <p className="type-b-body m-0 font-semibold text-tone-strong">
                    Er staan nog geen evenementen gepland.
                </p>
                <p className="type-b-small m-0 text-tone-muted">
                    Kijk binnenkort nog eens.
                </p>
            </div>
        </Wrap>
    );
};

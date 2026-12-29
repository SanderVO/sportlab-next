import type { Event } from "@/payload-types";
import {
    eventDayFormat,
    eventMonthFormat,
    eventTypeLabels,
    eventWeekdayFormat,
    eventTimeFormat,
} from "@/utilities/eventDisplay";

type EventHeadData = Pick<
    Event,
    "title" | "description" | "eventType" | "startsAt"
>;

export function EventPageHead({
    title,
    description,
    eventType,
    startsAt,
}: EventHeadData) {
    const start = new Date(startsAt);

    return (
        <div className="max-lg:order-1 max-lg:relative max-lg:flex max-lg:flex-col max-lg:gap-space-16 max-lg:pl-5 lg:contents">
            <span
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-0 w-px bg-ink lg:left-[132px]"
            />
            <span
                aria-hidden="true"
                className="absolute top-[14px] -left-1 size-[9px] rounded-pill bg-ink lg:top-[27px] lg:left-[128px]"
            />

            <time
                dateTime={startsAt}
                className="flex items-center gap-3 lg:col-start-1 lg:row-start-1 lg:block lg:pt-1.5"
            >
                <span className="type-app-number text-text-strong lg:type-display-l">
                    {eventDayFormat.format(start)}
                </span>
                <span className="block lg:mt-3">
                    <span className="type-web-meta block uppercase text-text-strong">
                        {eventMonthFormat.format(start)}
                    </span>
                    <span className="type-web-small block text-text-muted">
                        {eventWeekdayFormat.format(start)} ·{" "}
                        {eventTimeFormat.format(start)}
                    </span>
                </span>
            </time>

            <header className="flex flex-col gap-space-16 lg:col-start-2 lg:col-end-4 lg:row-start-1 lg:pl-space-28">
                <h1 className="type-heading-warm text-text-strong lg:type-web-h1">
                    {title}
                </h1>
                {description && (
                    <p className="type-lead max-w-web-measure text-text-body lg:type-web-lead">
                        {description}
                    </p>
                )}
                <span className="type-eyebrow self-start rounded-pill border border-control-border px-3 py-[5px] uppercase text-text-body">
                    {eventTypeLabels[eventType]}
                </span>
            </header>
        </div>
    );
}

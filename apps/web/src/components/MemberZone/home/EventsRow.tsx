import Link from "next/link";
import { useTranslations } from "next-intl";

import type { MemberEvent } from "@/memberZone/events";
import { EventCard } from "../events/EventCard";
import { linkClasses } from "../styles";

/** The rest is on Events. */
const MAX_EVENTS = 3;

/** The events on Overzicht: side by side, on phones one row that scrolls sideways. */
export function EventsRow({ events }: { events: MemberEvent[] }) {
    const t = useTranslations("events");
    // The program shows its own final event.
    const shown = events
        .filter((event) => !event.isFinalEvent)
        .slice(0, MAX_EVENTS);

    if (shown.length === 0) return null;

    return (
        <section
            aria-labelledby="home-events-title"
            className="flex flex-col gap-4"
        >
            <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h2
                    id="home-events-title"
                    className="m-0 type-app-h2 text-text-strong"
                >
                    {t("title")}
                </h2>
                <Link
                    href="/dashboard/events"
                    className={linkClasses("type-button")}
                >
                    {t("all")}
                </Link>
            </div>
            <ul className="m-0 flex list-none flex-wrap gap-space-24 p-0 max-md:-mx-app-gutter max-md:snap-x max-md:snap-mandatory max-md:scroll-px-app-gutter max-md:flex-nowrap max-md:gap-3 max-md:overflow-x-auto max-md:px-app-gutter max-md:pb-1">
                {shown.map((event) => (
                    // The detail pages of events come with the Events section.
                    <EventCard
                        key={event.id}
                        event={event}
                        href="/dashboard/events"
                    />
                ))}
            </ul>
        </section>
    );
}

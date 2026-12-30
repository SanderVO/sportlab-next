import Link from "next/link";
import { useTranslations } from "next-intl";

import type { MemberEvent } from "@/memberZone/events";
import { EVENTS_PATH } from "@/memberZone/paths";
import { cn } from "@/utilities/ui";
import { EventCard, eventSwipeRow } from "../events/EventCard";
import { standaloneLinkClasses } from "../styles";

/** The rest is on Events. */
const MAX_EVENTS = 3;

/** The events on Overzicht: side by side, on phones one row that scrolls sideways. */
export function EventsRow({ events }: { events: MemberEvent[] }) {
    const t = useTranslations("events");
    const shown = events.slice(0, MAX_EVENTS);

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
                <Link href={EVENTS_PATH} className={standaloneLinkClasses()}>
                    {t("all")}
                </Link>
            </div>
            <ul
                className={cn(
                    "m-0 flex list-none flex-wrap gap-space-24 p-0",
                    eventSwipeRow,
                )}
            >
                {shown.map((event) => (
                    <EventCard key={event.id} event={event} />
                ))}
            </ul>
        </section>
    );
}

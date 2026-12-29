import { Media } from "@/components/Media";
import type { Event, Media as MediaType } from "@/payload-types";
import {
    eventDarkGlow,
    eventFallbackWordmark,
    eventDateRange,
    eventTimeRange,
} from "@/utilities/eventDisplay";
import { EVENTS_PAGE_SLUG } from "@/utilities/eventPaths";
import { formatAddress, type eventPlace } from "@/utilities/eventPlace";
import { cn } from "@/utilities/ui";
import Link from "next/link";
import { EventContent } from "./EventContent";
import { EventFacts, type EventFact } from "./EventFacts";
import { EventPageHead } from "./EventPageHead";
import { EventSignup } from "./EventSignup";
import { EventSignupProvider } from "./EventSignupContext";

export type EventDetailData = Pick<
    Event,
    | "id"
    | "title"
    | "description"
    | "content"
    | "eventType"
    | "startsAt"
    | "endsAt"
    | "eventStatus"
    | "previousStartsAt"
    | "signupEnabled"
> & {
    place: ReturnType<typeof eventPlace>;
    bannerImage: MediaType | null;
};

export function EventDetail({ event }: { event: EventDetailData }) {
    const signupEnabled =
        event.signupEnabled === true && event.eventStatus !== "cancelled";

    const facts: EventFact[] = [
        { label: "Datum", value: eventDateRange(event.startsAt, event.endsAt) },
        { label: "Tijd", value: eventTimeRange(event.startsAt, event.endsAt) },
        {
            label: "Locatie",
            value: event.place.name,
            detail: formatAddress(event.place.address),
        },
    ];

    return (
        <EventSignupProvider eventId={event.id} signupEnabled={signupEnabled}>
            <div className="w-full bg-surface-page text-text-body">
                <div className="mx-auto w-full max-w-web-container px-web-gutter pt-space-24 pb-space-60 lg:pt-space-32 lg:pb-space-80">
                    <nav
                        aria-label="Kruimelpad"
                        className="type-web-meta uppercase"
                    >
                        <Link
                            href={`/${EVENTS_PAGE_SLUG}`}
                            className="text-text-strong underline underline-offset-4 hover:text-text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                        >
                            Evenementen
                        </Link>
                        <span className="text-text-muted">
                            {" "}
                            · {event.title}
                        </span>
                    </nav>

                    <div className="relative mt-space-24 max-lg:flex max-lg:flex-col max-lg:gap-space-24 lg:mt-space-32 lg:grid lg:grid-cols-[133px_minmax(0,1fr)_320px] lg:gap-x-0 lg:gap-y-10 xl:grid-cols-[133px_minmax(0,1fr)_380px]">
                        <EventPageHead
                            title={event.title}
                            description={event.description}
                            eventType={event.eventType}
                            startsAt={event.startsAt}
                            eventStatus={event.eventStatus}
                            previousStartsAt={event.previousStartsAt}
                        />

                        <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:min-w-0 lg:flex-col lg:gap-10 lg:pl-space-28 lg:pr-space-60">
                            <div
                                className={cn(
                                    "relative aspect-[16/10] w-full overflow-hidden rounded-card max-lg:order-2",
                                    !event.bannerImage && eventDarkGlow,
                                )}
                            >
                                {event.bannerImage ? (
                                    <Media
                                        fill
                                        resource={event.bannerImage}
                                        imgClassName="object-cover"
                                        size="(min-width: 1200px) 640px, (min-width: 1024px) 50vw, 100vw"
                                    />
                                ) : (
                                    <span
                                        aria-hidden="true"
                                        className={eventFallbackWordmark}
                                    >
                                        SPORTLAB
                                    </span>
                                )}
                            </div>

                            {event.content && (
                                <EventContent
                                    data={event.content}
                                    className="max-lg:order-4"
                                />
                            )}
                        </div>

                        <div className="contents lg:col-start-3 lg:row-start-2 lg:flex lg:min-w-0 lg:flex-col lg:gap-space-16">
                            <EventFacts facts={facts} />
                            {signupEnabled && (
                                <EventSignup startsAt={event.startsAt} />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </EventSignupProvider>
    );
}

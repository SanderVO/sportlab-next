import type { Event, Organization } from "@/payload-types";
import { eventPlace } from "@/utilities/eventPlace";

type JsonLdEvent = Pick<
    Event,
    | "title"
    | "description"
    | "startsAt"
    | "endsAt"
    | "location"
    | "address"
    | "eventStatus"
    | "previousStartsAt"
    | "signupEnabled"
    | "signupOpenAt"
    | "capacity"
>;

const eventStatuses: Record<NonNullable<Event["eventStatus"]>, string> = {
    scheduled: "EventScheduled",
    rescheduled: "EventRescheduled",
    cancelled: "EventCancelled",
};

const isoDate = (value: string): string => new Date(value).toISOString();

/**
 * The schema.org Event of an event page. It leaves out whether spots are left: the page is cached
 * for up to a day, so search engines could read an outdated answer.
 */
export const eventJsonLd = ({
    event,
    organization,
    siteUrl,
    eventUrl,
    imageUrl,
}: {
    event: JsonLdEvent;
    organization: Organization | null;
    siteUrl: string;
    eventUrl: string;
    imageUrl?: string;
}) => {
    const status = event.eventStatus ?? "scheduled";
    const place = eventPlace(event, organization);
    // Sign-up through the website is always free; an event without it may cost money elsewhere.
    const isFree = event.signupEnabled === true;

    return {
        "@context": "https://schema.org",
        "@type": "Event",
        name: event.title,
        ...(event.description && { description: event.description }),
        startDate: isoDate(event.startsAt),
        ...(event.endsAt && { endDate: isoDate(event.endsAt) }),
        ...(status === "rescheduled" &&
            event.previousStartsAt && {
                previousStartDate: isoDate(event.previousStartsAt),
            }),
        ...(imageUrl && { image: [imageUrl] }),
        url: eventUrl,
        eventStatus: `https://schema.org/${eventStatuses[status]}`,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: {
            "@type": "Place",
            name: place.name,
            ...(place.address && {
                address: {
                    "@type": "PostalAddress",
                    streetAddress: place.address.streetAddress || undefined,
                    postalCode: place.address.postalCode || undefined,
                    addressLocality: place.address.addressLocality || undefined,
                    addressCountry: place.address.addressCountry || undefined,
                },
            }),
        },
        organizer: {
            "@type": ["LocalBusiness", "ExerciseGym"],
            // The gym itself, described in full by the site layout.
            "@id": `${siteUrl}/#organization`,
            name: organization?.name || "Sportlab Groningen",
            url: siteUrl,
        },
        ...(isFree && {
            isAccessibleForFree: true,
            ...(event.capacity && { maximumAttendeeCapacity: event.capacity }),
        }),
        ...(isFree &&
            status !== "cancelled" && {
                offers: {
                    "@type": "Offer",
                    price: 0,
                    priceCurrency: "EUR",
                    url: `${eventUrl}#inschrijven`,
                    ...(event.signupOpenAt && {
                        validFrom: isoDate(event.signupOpenAt),
                    }),
                },
            }),
    };
};

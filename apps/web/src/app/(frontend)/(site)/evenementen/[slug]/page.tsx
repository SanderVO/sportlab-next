import {
    EventDetail,
    type EventDetailData,
} from "@/components/EventDetail/EventDetail";
import { LivePreviewListener } from "@/components/LivePreviewListener";
import {
    PayloadRedirects,
    applyPayloadRedirects,
} from "@/components/PayloadRedirects";
import type { Organization } from "@/payload-types";
import { eventJsonLd } from "@/utilities/eventJsonLd";
import { eventPlace } from "@/utilities/eventPlace";
import { EVENTS_PAGE_SLUG, eventPath } from "@/utilities/eventPaths";
import { getImageURL } from "@/utilities/generateMeta";
import { getCachedGlobal } from "@/utilities/getGlobals";
import { getServerSideURL, toAbsoluteUrl } from "@/utilities/getURL";
import { mergeOpenGraph } from "@/utilities/mergeOpenGraph";
import configPromise from "@payload-config";
import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { permanentRedirect } from "next/navigation";
import { getPayload } from "payload";
import { cache } from "react";

type Args = {
    params: Promise<{
        slug?: string;
    }>;
};

// Revalidated on edit via revalidatePath in the Events hook; this is the fallback window.
export const revalidate = 86400;

// Render on first visit instead of at build time, so the build needs no database.
export async function generateStaticParams() {
    return [];
}

const queryEventBySlug = cache(async ({ slug }: { slug: string }) => {
    const { isEnabled: draft } = await draftMode();

    const payload = await getPayload({ config: configPromise });

    const result = await payload.find({
        collection: "events",
        draft,
        joins: false,
        depth: 2,
        limit: 1,
        pagination: false,
        overrideAccess: draft,
        select: {
            title: true,
            slug: true,
            description: true,
            content: true,
            eventType: true,
            bannerImage: true,
            startsAt: true,
            endsAt: true,
            location: true,
            address: true,
            eventStatus: true,
            previousStartsAt: true,
            signupEnabled: true,
            signupOpenAt: true,
            capacity: true,
        },
        where: {
            slug: {
                equals: slug,
            },
        },
    });

    return result.docs?.[0] || null;
});

const queryPageBySlug = cache(async ({ slug }: { slug: string }) => {
    const { isEnabled: draft } = await draftMode();

    const payload = await getPayload({ config: configPromise });

    const result = await payload.find({
        collection: "pages",
        draft,
        limit: 1,
        pagination: false,
        overrideAccess: draft,
        select: {
            slug: true,
        },
        where: {
            slug: {
                equals: slug,
            },
        },
    });

    return result.docs?.[0] || null;
});

const bannerImageOf = (event: { bannerImage?: unknown }) =>
    event.bannerImage &&
    typeof event.bannerImage === "object" &&
    "url" in event.bannerImage
        ? (event.bannerImage as EventDetailData["bannerImage"])
        : null;

export async function generateMetadata({
    params: paramsPromise,
}: Args): Promise<Metadata> {
    const { slug = "" } = await paramsPromise;
    const decodedSlug = decodeURIComponent(slug);
    const event = await queryEventBySlug({ slug: decodedSlug });

    if (!event) return {};

    const canonicalUrl = `${getServerSideURL()}${eventPath(event.slug ?? decodedSlug)}`;
    const title = `${event.title} | Sportlab Groningen`;
    const description = event.description ?? undefined;
    const ogImage = getImageURL(bannerImageOf(event));

    return {
        title,
        description,
        alternates: { canonical: canonicalUrl },
        openGraph: mergeOpenGraph({
            description: description ?? "",
            images: ogImage
                ? [
                      {
                          url: ogImage,
                      },
                  ]
                : undefined,
            title,
            url: canonicalUrl,
        }),
    };
}

export default async function EventPage({ params: paramsPromise }: Args) {
    const { isEnabled: draft } = await draftMode();
    const { slug = "" } = await paramsPromise;
    const decodedSlug = decodeURIComponent(slug);
    const url = eventPath(decodedSlug);
    const event = await queryEventBySlug({ slug: decodedSlug });

    if (!event) {
        const page = await queryPageBySlug({ slug: decodedSlug });

        if (page) {
            permanentRedirect(`/${decodedSlug}`);
        }

        await applyPayloadRedirects({ url });

        return null;
    }

    const organization = (await getCachedGlobal(
        "organization",
        1,
    )) as Organization | null;

    const siteUrl = getServerSideURL();
    const eventUrl = `${siteUrl}${eventPath(event.slug ?? decodedSlug)}`;
    const bannerImage = bannerImageOf(event);

    const imageUrl = bannerImage?.url
        ? bannerImage.url.startsWith("/")
            ? `${siteUrl}${bannerImage.url}`
            : toAbsoluteUrl(bannerImage.url)
        : undefined;

    const eventSchema = eventJsonLd({
        event,
        organization,
        siteUrl,
        eventUrl,
        imageUrl,
    });

    const breadcrumbJsonLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            {
                "@type": "ListItem",
                position: 1,
                name: "Evenementen",
                item: `${siteUrl}/${EVENTS_PAGE_SLUG}`,
            },
            {
                "@type": "ListItem",
                position: 2,
                name: event.title,
                item: eventUrl,
            },
        ],
    };

    const detail: EventDetailData = {
        id: event.id,
        title: event.title,
        description: event.description,
        content: event.content,
        eventType: event.eventType,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        eventStatus: event.eventStatus,
        previousStartsAt: event.previousStartsAt,
        place: eventPlace(event, organization),
        signupEnabled: event.signupEnabled,
        bannerImage,
    };

    return (
        <>
            <PayloadRedirects disableNotFound url={url} />

            {draft && <LivePreviewListener />}

            <script
                id="event-jsonld"
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(eventSchema).replace(
                        /</g,
                        "\\u003c",
                    ),
                }}
            />
            <script
                id="breadcrumb-jsonld"
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(breadcrumbJsonLd).replace(
                        /</g,
                        "\\u003c",
                    ),
                }}
            />

            <EventDetail event={detail} />
        </>
    );
}

import { eventPath } from "@/utilities/eventPaths";
import config from "@payload-config";
import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { getPayload } from "payload";

// Not prerendered at build (needs the DB); the data itself is cached below.
export const dynamic = "force-dynamic";

// Published working copies duplicate a real page, so keep them out of the
// sitemap. Add slugs here when a "…-backup" page has to stay published.
const EXCLUDED_SLUGS = new Set(["small-group-training-backup"]);

// Fallback window in case a revalidateTag("pages-sitemap") call is ever missed
const getPagesSitemap = unstable_cache(
    async () => {
        const payload = await getPayload({ config });

        const SITE_URL = "https://sportlabgroningen.nl";

        const results = await payload.find({
            collection: "pages",
            overrideAccess: false,
            draft: false,
            depth: 0,
            limit: 1000,
            pagination: false,
            where: {
                _status: {
                    equals: "published",
                },
            },
            select: {
                slug: true,
                updatedAt: true,
            },
        });

        const dateFallback = new Date().toISOString();

        const sitemap = results.docs
            ? results.docs
                  .filter(
                      (page) =>
                          typeof page?.slug === "string" &&
                          page.slug.length > 0 &&
                          !EXCLUDED_SLUGS.has(page.slug),
                  )
                  .map((page) => {
                      return {
                          loc:
                              page?.slug === "home"
                                  ? `${SITE_URL}`
                                  : `${SITE_URL}/${page?.slug}`,
                          lastmod: page.updatedAt || dateFallback,
                      };
                  })
            : [];

        return [...sitemap];
    },
    ["pages-sitemap"],
    {
        tags: ["pages-sitemap"],
        revalidate: 86400,
    },
);

// Fallback window in case a revalidateTag("events-sitemap") call is ever missed
const getEventsSitemap = unstable_cache(
    async () => {
        const payload = await getPayload({ config });

        const SITE_URL = "https://sportlabgroningen.nl";

        const results = await payload.find({
            collection: "events",
            overrideAccess: false,
            draft: false,
            depth: 0,
            limit: 1000,
            pagination: false,
            where: {
                and: [
                    {
                        _status: {
                            equals: "published",
                        },
                    },
                    {
                        slug: {
                            exists: true,
                        },
                    },
                ],
            },
            select: {
                slug: true,
                updatedAt: true,
            },
        });

        const dateFallback = new Date().toISOString();

        return results.docs.flatMap((event) =>
            typeof event.slug === "string" && event.slug.length > 0
                ? [
                      {
                          loc: `${SITE_URL}${eventPath(event.slug)}`,
                          lastmod: event.updatedAt || dateFallback,
                      },
                  ]
                : [],
        );
    },
    ["events-sitemap"],
    {
        tags: ["events-sitemap"],
        revalidate: 86400,
    },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = "https://sportlabgroningen.nl";

    const [pagesSitemap, eventsSitemap] = await Promise.all([
        getPagesSitemap(),
        getEventsSitemap(),
    ]);

    const allUrls = [...pagesSitemap, ...eventsSitemap];

    return allUrls.map((entry) => ({
        url: entry.loc,
        lastModified: entry.lastmod,
        priority: entry.loc === baseUrl ? 1 : 0.8,
        changeFrequency: "weekly",
    }));
}

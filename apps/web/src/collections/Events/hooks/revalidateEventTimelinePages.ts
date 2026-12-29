import { eventPath } from "@/utilities/eventPaths";
import { purgeCloudflarePaths } from "@/utilities/purgeCloudflare";
import { revalidatePath, revalidateTag } from "next/cache";
import type {
    CollectionAfterChangeHook,
    CollectionAfterDeleteHook,
    PayloadRequest,
} from "payload";

/** Pages are cached, so a changed event has to refresh every page that shows the timeline. */
const revalidatePagesWithTimeline = async ({ payload }: PayloadRequest) => {
    const { docs: pages } = await payload.find({
        collection: "pages",
        depth: 0,
        pagination: false,
        where: { _status: { equals: "published" } },
        select: { slug: true, layout: true },
    });

    const paths = pages
        .filter((page) =>
            page.layout?.some((block) => block.blockType === "eventTimeline"),
        )
        .map((page) => (page.slug === "home" ? "/" : `/${page.slug}`));

    paths.forEach((path) => revalidatePath(path));
    await purgeCloudflarePaths(paths, payload.logger);
};

/** Refreshes the event's detail page, the events sitemap and the pages that show the timeline. */
const revalidateEventChange = async (req: PayloadRequest, paths: string[]) => {
    const uniquePaths = [...new Set(paths)];

    if (uniquePaths.length > 0) {
        uniquePaths.forEach((path) => revalidatePath(path));
        await purgeCloudflarePaths(uniquePaths, req.payload.logger);
    }

    revalidateTag("events-sitemap", "max");
    await revalidatePagesWithTimeline(req);
};

export const revalidateEventTimelineOnChange: CollectionAfterChangeHook =
    async ({ doc, previousDoc, req }) => {
        if (req.context.disableRevalidate) return doc;

        const isPublished = doc._status === "published";
        const wasPublished = previousDoc?._status === "published";

        // A draft of a never-published event is not on the website yet.
        if (!isPublished && !wasPublished) return doc;

        if (!isPublished && wasPublished) {
            // Saving a draft of a published event leaves the live document untouched; only an
            // unpublish changes what the website serves.
            const liveDoc = await req.payload.findByID({
                collection: "events",
                id: doc.id,
                depth: 0,
                draft: false,
                select: { _status: true },
                overrideAccess: true,
                req,
            });

            if (liveDoc?._status === "published") return doc;
        }

        const paths: string[] = [];

        if (doc.slug) paths.push(eventPath(doc.slug));

        if (
            wasPublished &&
            previousDoc?.slug &&
            previousDoc.slug !== doc.slug
        ) {
            paths.push(eventPath(previousDoc.slug));
        }

        await revalidateEventChange(req, paths);

        return doc;
    };

export const revalidateEventTimelineOnDelete: CollectionAfterDeleteHook =
    async ({ doc, req }) => {
        if (req.context.disableRevalidate) return doc;

        // Only published events are on the website; deleting a draft changes nothing live.
        if (doc._status !== "published") return doc;

        const paths = doc.slug ? [eventPath(doc.slug)] : [];

        await revalidateEventChange(req, paths);

        return doc;
    };

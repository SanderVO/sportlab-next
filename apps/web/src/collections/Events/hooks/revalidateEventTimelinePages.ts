import type { Event } from "@/payload-types";
import { eventPath } from "@/utilities/eventPaths";
import { purgeCloudflarePaths } from "@/utilities/purgeCloudflare";
import { revalidatePath, revalidateTag } from "next/cache";
import type {
    CollectionAfterChangeHook,
    CollectionAfterDeleteHook,
    CollectionBeforeChangeHook,
    PayloadRequest,
} from "payload";

export type LiveEventState = {
    slug: string | null;
    isPublished: boolean;
    eventStatus: Event["eventStatus"];
    startsAt: string | null;
    capacity: number | null;
    signupEnabled: boolean;
    signupOpenAt: string | null;
    signupCloseAt: string | null;
};

const liveStateKey = (id: number | string) => `eventsLiveState:${String(id)}`;

/**
 * The live state of an event: the main collection row, not the latest version. `previousDoc`
 * in afterChange is the latest version (possibly a draft), so it can't tell us what the public
 * page currently serves.
 */
const readLiveEventState = async (
    req: PayloadRequest,
    id: number | string,
): Promise<LiveEventState> => {
    const liveDoc = await req.payload.findByID({
        collection: "events",
        id,
        depth: 0,
        draft: false,
        disableErrors: true,
        select: {
            slug: true,
            _status: true,
            eventStatus: true,
            startsAt: true,
            capacity: true,
            signupEnabled: true,
            signupOpenAt: true,
            signupCloseAt: true,
        },
        overrideAccess: true,
        req,
    });

    return {
        slug: liveDoc?.slug ?? null,
        isPublished: liveDoc?._status === "published",
        eventStatus: liveDoc?.eventStatus,
        startsAt: liveDoc?.startsAt ?? null,
        capacity:
            typeof liveDoc?.capacity === "number" ? liveDoc.capacity : null,
        signupEnabled: liveDoc?.signupEnabled === true,
        signupOpenAt: liveDoc?.signupOpenAt ?? null,
        signupCloseAt: liveDoc?.signupCloseAt ?? null,
    };
};

/** The live state before the current update, as captureEventLiveState stored it. */
export const liveEventStateBefore = (
    req: PayloadRequest,
    id: number | string,
) => req.context[liveStateKey(id)] as LiveEventState | undefined;

/** Stores the live state before an update so afterChange can refresh the previous public page. */
export const captureEventLiveState: CollectionBeforeChangeHook = async ({
    data,
    operation,
    originalDoc,
    req,
}) => {
    if (operation !== "update" || req.context.disableRevalidate) return data;

    const id = originalDoc?.id;

    if (!id) return data;

    // Read first, then store: the query replaces `req.context` with a new object, so assigning
    // the awaited result directly would write to the old one.
    const liveState = await readLiveEventState(req, id);
    req.context[liveStateKey(id)] = liveState;

    return data;
};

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
    async ({ doc, req }) => {
        if (req.context.disableRevalidate) return doc;

        const key = liveStateKey(doc.id);
        const before = liveEventStateBefore(req, doc.id);
        delete req.context[key];

        const after = await readLiveEventState(req, doc.id);
        const wasPublished = before?.isPublished === true;
        const isPublished = after.isPublished;

        // Neither the previous nor the current live document is public.
        if (!wasPublished && !isPublished) return doc;

        // Saving a draft of a published event leaves the live document untouched.
        if (wasPublished && isPublished && doc._status === "draft") return doc;

        const paths: string[] = [];

        if (wasPublished && before?.slug) paths.push(eventPath(before.slug));
        if (isPublished && after.slug) paths.push(eventPath(after.slug));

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

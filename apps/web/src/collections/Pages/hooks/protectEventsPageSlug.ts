import { EVENTS_PAGE_SLUG } from "@/utilities/eventPaths";
import { adminLanguage, message } from "@/utilities/messages";
import { APIError, type CollectionBeforeChangeHook } from "payload";

/**
 * The public event pages live under `/<events slug>/...`, so the page that owns that
 * segment may be edited but not moved to another slug.
 */
export const protectEventsPageSlug: CollectionBeforeChangeHook = ({
    data,
    originalDoc,
    req,
}) => {
    if (!data || originalDoc?.slug !== EVENTS_PAGE_SLUG) return data;

    if (data.slug !== undefined && data.slug !== EVENTS_PAGE_SLUG) {
        throw new APIError(
            message(adminLanguage(req.headers), "eventsPageSlugLocked"),
            400,
            undefined,
            true,
        );
    }

    return data;
};

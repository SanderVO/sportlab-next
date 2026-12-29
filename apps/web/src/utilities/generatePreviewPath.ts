import type { CollectionSlug, PayloadRequest } from "payload";
import { EVENTS_PAGE_SLUG } from "./eventPaths";

const collectionPrefixMap: Partial<Record<CollectionSlug, string>> = {
    posts: "/blog",
    pages: "",
    events: `/${EVENTS_PAGE_SLUG}`,
};

type Props = {
    collection: keyof typeof collectionPrefixMap;
    slug: string;
    req: PayloadRequest;
};

export const generatePreviewPath = ({ collection, slug }: Props) => {
    if (slug === undefined || slug === null) {
        return null;
    }

    const encodedSlug = encodeURIComponent(slug);

    const encodedParams = new URLSearchParams({
        slug: encodedSlug,
        collection,
        path: `${collectionPrefixMap[collection]}/${encodedSlug}`,
        previewSecret: process.env.PREVIEW_SECRET || "",
    });

    const url = `/next/preview?${encodedParams.toString()}`;

    return url;
};

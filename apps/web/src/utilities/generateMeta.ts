import type { Metadata } from "next";
import type { Config, Media, Page, Post } from "../payload-types";
import { getServerSideURL } from "./getURL";
import customImageLoader from "./imageLoader";
import { mergeOpenGraph } from "./mergeOpenGraph";

export const getImageURL = (
    image?: Media | Config["db"]["defaultIDType"] | null,
) => {
    if (!image) {
        return null;
    }

    return customImageLoader({
        src: typeof image === "string" ? image : (image as Media)?.url || "",
        width: 1200,
        quality: 85,
    });
};

export const generateMeta = async (args: {
    doc: Partial<Page> | Partial<Post> | null;
    /** Canonical path of the page, e.g. "/over-ons" or "/" for the homepage. */
    path?: string;
}): Promise<Metadata> => {
    const { doc, path } = args;

    const canonicalUrl = path ? `${getServerSideURL()}${path}` : undefined;

    const ogImage = getImageURL(doc?.meta?.image);

    const pageTitle = doc?.meta?.title || doc?.title;

    const title = pageTitle
        ? pageTitle + " | Sportlab Groningen"
        : "Sportlab Groningen";

    return {
        title,
        description: doc?.meta?.description,
        ...(canonicalUrl && { alternates: { canonical: canonicalUrl } }),
        openGraph: mergeOpenGraph({
            description: doc?.meta?.description || "",
            images: ogImage
                ? [
                      {
                          url: ogImage,
                      },
                  ]
                : undefined,
            title,
            url: canonicalUrl ?? getServerSideURL(),
        }),
    };
};

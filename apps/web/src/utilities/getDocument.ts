import type { Config } from "@/payload-types";
import configPromise from "@payload-config";
import { unstable_cache } from "next/cache";
import { getPayload } from "payload";

type Collection = keyof Config["collections"];

async function getDocument(collection: Collection, slug: string, depth = 0) {
    const payload = await getPayload({ config: configPromise });

    const page = await payload.find({
        collection,
        depth,
        limit: 1,
        pagination: false,
        where: {
            slug: {
                equals: slug,
            },
        },
    });

    return page.docs[0];
}

/**
 * Cached for a day per collection and slug, tagged `<collection>_<slug>`.
 */
export const getCachedDocument = (collection: Collection, slug: string) =>
    unstable_cache(
        async () => getDocument(collection, slug),
        [collection, slug],
        {
            tags: [`${collection}_${slug}`],
            revalidate: 86400,
        },
    )();

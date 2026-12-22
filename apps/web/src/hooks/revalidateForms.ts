import { revalidatePath } from "next/cache";
import type {
    CollectionAfterChangeHook,
    CollectionAfterDeleteHook,
    PayloadRequest,
} from "payload";
import { purgeCloudflareEverything } from "../utilities/purgeCloudflare";

/**
 * A form is populated into the HTML of every page that embeds it (as a block or inside rich text),
 * so a form change must refresh those pages. Finding them is impractical (forms can sit inside
 * Lexical JSON), and forms change rarely, so refresh the whole site and purge the whole zone.
 */
const revalidateAll = async ({ payload, context }: PayloadRequest) => {
    if (context.disableRevalidate) return;

    payload.logger.info("Revalidating all pages after a form change");

    revalidatePath("/", "layout");
    await purgeCloudflareEverything(payload.logger);
};

export const revalidateForm: CollectionAfterChangeHook = async ({
    doc,
    req,
}) => {
    await revalidateAll(req);
    return doc;
};

export const revalidateFormDelete: CollectionAfterDeleteHook = async ({
    doc,
    req,
}) => {
    await revalidateAll(req);
    return doc;
};

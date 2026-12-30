import type { User } from "@/payload-types";
import { isPublicApiError } from "@/utilities/eventRegistration";
import { languageOf, message } from "@/utilities/messages";
import config from "@payload-config";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getPayload } from "payload";

export type ActionResult = { ok: true } | { ok: false; error: string };

/**
 * The Payload instance, the signed-in user and the language to answer them in: the one saved on
 * their account, also for coaches and admins, because this is the member zone and not the CMS.
 */
export const getLessonActionContext = async () => {
    const payload = await getPayload({ config });
    const requestHeaders = await headers();
    const { user } = await payload.auth({ headers: requestHeaders });

    return { payload, user, language: languageOf(user) };
};

/** The signed-in member, or null for guests and MCP API keys (those aren't member sessions). */
export const memberOf = (user: unknown): User | null => {
    if (!user || typeof user !== "object") return null;
    if (
        "collection" in user &&
        (user as { collection?: unknown }).collection === "payload-mcp-api-keys"
    ) {
        return null;
    }

    return user as User;
};

/**
 * An error for the user: what a hook refused with, or a generic message for anything else. The
 * check is by field, not `instanceof`: a production build bundles Payload more than once, so a
 * hook's error can come from another copy of the APIError class.
 */
export const actionError = (
    error: unknown,
    language: ReturnType<typeof languageOf>,
): ActionResult => ({
    ok: false,
    error: isPublicApiError(error)
        ? error.message
        : message(language, "genericError"),
});

/** After a booking changes: credits, spots and lists show on every page of the member zone. */
export const refreshMemberZone = () => revalidatePath("/dashboard", "layout");

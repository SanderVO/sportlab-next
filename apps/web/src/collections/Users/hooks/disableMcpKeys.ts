import type {
    CollectionAfterChangeHook,
    CollectionAfterOperationHook,
    CollectionBeforeOperationHook,
    PayloadRequest,
} from "payload";

import type { User } from "@/payload-types";

const PASSWORD_CHANGED = "passwordChanged";

/** Removes the secret of the users' MCP keys. The keys stay listed, and can get a new secret. */
const disableKeysOf = async (userIDs: number[], req: PayloadRequest) => {
    if (!userIDs.length) return;

    await req.payload.update({
        collection: "payload-mcp-api-keys",
        where: {
            and: [
                { user: { in: userIDs } },
                { enableAPIKey: { not_equals: false } },
            ],
        },
        data: { enableAPIKey: false, apiKey: null },
        depth: 0,
        overrideAccess: true,
        req,
    });
};

/** Payload removes the password from the data while it saves, so remember that there was one. */
export const notePasswordChange: CollectionBeforeOperationHook = ({
    args,
    context,
    operation,
}) => {
    if (operation !== "update") return;

    context[PASSWORD_CHANGED] = Boolean(
        (args as { data?: { password?: unknown } }).data?.password,
    );
};

/**
 * A new password ends the other sessions, so it has to end the user's MCP keys too: someone who
 * got into the account could have made one.
 */
export const disableKeysOnNewPassword: CollectionAfterOperationHook = async ({
    operation,
    req,
    result,
}) => {
    if (operation === "resetPassword") {
        const { user } = result as { user?: Pick<User, "id"> | null };

        if (user) await disableKeysOf([user.id], req);
    }

    if (
        (operation === "update" || operation === "updateByID") &&
        req.context[PASSWORD_CHANGED]
    ) {
        req.context[PASSWORD_CHANGED] = false;

        // One user, or a list after a bulk update.
        const updated = result as User | { docs: User[] };
        const users = "docs" in updated ? updated.docs : [updated];

        await disableKeysOf(
            users.map(({ id }) => id),
            req,
        );
    }

    return result;
};

/** Like the sessions: keys don't come back when the account is activated again. */
export const disableKeysOnDeactivation: CollectionAfterChangeHook<
    User
> = async ({ doc, previousDoc, req }) => {
    if (doc.status === "inactive" && previousDoc?.status !== "inactive") {
        await disableKeysOf([doc.id], req);
    }

    return doc;
};

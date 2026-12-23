import {
    AuthenticationError,
    type CollectionAfterReadHook,
    type CollectionBeforeChangeHook,
    type CollectionBeforeLoginHook,
} from "payload";

import type { User } from "../../../payload-types";

/** An inactive account can't log in, also not through a reset link. Same answer as a wrong password. */
export const refuseInactiveLogin: CollectionBeforeLoginHook<User> = ({
    req,
    user,
}) => {
    if (user.status === "inactive") throw new AuthenticationError(req.t);

    return user;
};

/** Deactivating ends every session, so they don't come back when the account is activated again. */
export const endSessionsOnDeactivation: CollectionBeforeChangeHook<User> = ({
    data,
}) => {
    if (data.status === "inactive") data.sessions = [];

    return data;
};

/**
 * Payload accepts a token when its session is on the user it loads for the request. Without
 * sessions, tokens of accounts that were already inactive are refused too.
 */
export const hideInactiveSessions: CollectionAfterReadHook<User> = ({ doc }) =>
    doc.status === "inactive" && doc.sessions?.length
        ? { ...doc, sessions: [] }
        : doc;

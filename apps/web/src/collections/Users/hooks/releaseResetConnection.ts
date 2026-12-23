import { killTransaction, type CollectionBeforeOperationHook } from "payload";

/**
 * Payload opens a transaction for a reset request and then waits for a second database connection
 * while it holds the first. As many simultaneous requests as the pool has connections then wait
 * for each other forever, and the whole site with them. Nothing has been written yet here, so end
 * the transaction: the request continues with one connection at a time.
 */
export const releaseResetConnection: CollectionBeforeOperationHook = async ({
    operation,
    req,
}) => {
    if (operation === "forgotPassword") await killTransaction(req);
};

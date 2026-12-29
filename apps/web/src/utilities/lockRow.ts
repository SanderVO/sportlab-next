import { sql } from "@payloadcms/db-postgres";
import type { Payload, PayloadRequest } from "payload";

type Context = { payload: Payload; req?: Partial<PayloadRequest> };

type TransactionDb = {
    execute: (query: ReturnType<typeof sql>) => Promise<unknown>;
};

/**
 * Locks a row until the current transaction ends (`SELECT ... FOR UPDATE`), so concurrent
 * claims on the same row run one after the other: the checks that follow then see what the
 * previous claim committed. Without a transaction there is nothing to hold the lock, so it
 * does nothing.
 */
export const lockRow = async (
    { payload, req }: Context,
    table: string,
    id: number,
): Promise<void> => {
    const transactionID = await req?.transactionID;

    if (!transactionID) return;

    const sessions = (
        payload.db as unknown as {
            sessions?: Record<string, { db: TransactionDb }>;
        }
    ).sessions;

    await sessions?.[transactionID]?.db.execute(
        sql`SELECT 1 FROM ${sql.identifier(table)} WHERE "id" = ${id} FOR UPDATE`,
    );
};

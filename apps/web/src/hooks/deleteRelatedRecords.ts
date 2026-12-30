import type { CollectionBeforeDeleteHook, CollectionSlug } from "payload";

/** Which parent document's related records are being deleted right now, on this request. */
export type DeletingRelatedRecords = {
    /** The collection the deleted records belong to. */
    collection: CollectionSlug;
    /** The relationship field that points at the parent. */
    field: string;
    /** The parent's id. */
    id: number | string;
};

/**
 * Removes related records from `collection` before the document itself is deleted. Relationship
 * foreign keys are `ON DELETE set null`, which fails on NOT NULL columns, so the rows have to go
 * first; `req` keeps this in the delete's transaction.
 *
 * While it runs, `req.context.deletingRelated` says which parent the records are going with, so
 * hooks of those records can tell the two cases apart: the event waitlist offers no spots while
 * the event itself is being deleted, while deleting a user still frees their spot.
 */
export const deleteRelatedRecords =
    (collection: CollectionSlug, field = "user"): CollectionBeforeDeleteHook =>
    async ({ id, req }) => {
        const context = req.context as {
            deletingRelated?: DeletingRelatedRecords;
        };
        const previous = context.deletingRelated;

        context.deletingRelated = { collection, field, id };

        try {
            await req.payload.delete({
                collection,
                where: { [field]: { equals: id } },
                req,
                overrideAccess: true,
            });
        } finally {
            context.deletingRelated = previous;
        }
    };

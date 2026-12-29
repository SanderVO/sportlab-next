import { languageOf, message } from "@/utilities/messages";
import { relationshipID } from "@/utilities/relationshipID";
import { APIError, type CollectionBeforeValidateHook } from "payload";

const field = (
    data: Record<string, unknown>,
    originalDoc: Record<string, unknown> | undefined,
    name: string,
): unknown => (name in data ? data[name] : originalDoc?.[name]);

const hasText = (value: unknown): boolean =>
    typeof value === "string" && value.trim().length > 0;

/**
 * A registration belongs to either a member (`user`) or a guest, whose first name, last name
 * and email are required. An anonymized registration keeps its spot without the personal
 * details. Guest emails are stored normalized so the unique index on (event, guestEmail)
 * catches duplicates in any casing.
 */
export const validateRegistrationIdentity: CollectionBeforeValidateHook = ({
    data,
    originalDoc,
    req,
}) => {
    if (!data) return data;

    const record = data as Record<string, unknown>;
    const original = originalDoc as Record<string, unknown> | undefined;

    const userID = relationshipID(field(record, original, "user"));
    const firstName = field(record, original, "guestFirstName");
    const lastName = field(record, original, "guestLastName");
    const rawEmail = field(record, original, "guestEmail");
    const anonymizedAt = field(record, original, "anonymizedAt");
    const email =
        typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : rawEmail;

    if (userID) {
        // A registration with a user is not a guest registration; clear leftover guest details.
        record.guestFirstName = null;
        record.guestLastName = null;
        record.guestEmail = null;
        record.guestPhone = null;

        return data;
    }

    if (typeof email === "string") {
        record.guestEmail = email;
    }

    const isAnonymized = Boolean(anonymizedAt);
    const hasIdentity =
        hasText(firstName) &&
        (isAnonymized || (hasText(lastName) && hasText(email)));

    if (!hasIdentity) {
        throw new APIError(
            message(
                languageOf(req.user, req.headers),
                "eventRegistrationIdentity",
            ),
            400,
            undefined,
            true,
        );
    }

    return data;
};

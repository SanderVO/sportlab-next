import {
    APIError,
    ValidationError,
    type CollectionBeforeOperationHook,
    type Payload,
    type PayloadRequest,
} from "payload";

import type { User } from "@/payload-types";
import { createAttemptLimit } from "@/utilities/attemptLimit";
import {
    languageOf,
    message,
    type Language,
    type MessageKey,
} from "@/utilities/messages";
import { verifyPassword } from "@/utilities/verifyPassword";
import { RolesEnum } from "../roles";

/** Per account, so a borrowed session can't be used to guess the password. Only wrong ones count. */
const attempts = createAttemptLimit({ max: 5, windowMs: 15 * 60 * 1000 });

/**
 * Refuses unless `currentPassword` is the user's password. Also called by the member zone's
 * password form, which asks admins too: a field that isn't checked would mislead them.
 */
export const checkCurrentPassword = async ({
    currentPassword,
    language,
    payload,
    req,
    user,
}: {
    currentPassword: unknown;
    language: Language;
    payload: Payload;
    req?: PayloadRequest;
    user: Pick<User, "id">;
}): Promise<void> => {
    const refuse = (key: MessageKey) =>
        new ValidationError(
            {
                collection: "users",
                errors: [
                    {
                        label: message(language, "currentPassword"),
                        path: "currentPassword",
                        message: message(language, key),
                    },
                ],
            },
            req?.t,
        );

    if (typeof currentPassword !== "string" || !currentPassword) {
        throw refuse("currentPasswordRequired");
    }

    const key = String(user.id);

    if (!attempts.take(key)) {
        throw new APIError(
            message(language, "tooManyAttempts"),
            429,
            undefined,
            true,
        );
    }

    const stored = await payload.db.findOne<{
        id: number;
        hash?: string | null;
        salt?: string | null;
    }>({
        collection: "users",
        where: { id: { equals: user.id } },
        req,
    });

    if (!(await verifyPassword(currentPassword, stored))) {
        throw refuse("currentPasswordWrong");
    }

    attempts.refund(key);
};

/**
 * Members, coaches and editors have to know their current password to change it (`currentPassword`
 * next to `password` in the request), so an unlocked phone or a stolen session isn't enough to
 * take over the account. Admins manage accounts in the CMS and never need it. The reset link
 * doesn't come through here: it proves access to the mailbox instead.
 */
export const requireCurrentPassword: CollectionBeforeOperationHook = async ({
    args,
    operation,
    overrideAccess,
    req,
}) => {
    if (operation !== "update") return;

    const { data } = args as { data?: Record<string, unknown> };

    if (!data) return;

    const { currentPassword } = data;
    // Never passed on: it isn't a field.
    delete data.currentPassword;

    const user = req.user as User | null;

    // Without a user, access control refuses the update. Scripts and seeds override access.
    if (!data.password || overrideAccess === true || !user) return;

    if (user.roles?.includes(RolesEnum.ADMIN)) return;

    await checkCurrentPassword({
        currentPassword,
        language: languageOf(user, req.headers),
        payload: req.payload,
        req,
        user,
    });
};

import { ValidationError, type CollectionBeforeOperationHook } from "payload";

import { languageOf, message } from "@/utilities/messages";
import { MIN_PASSWORD_LENGTH } from "@/utilities/passwordPolicy";

/**
 * Payload itself accepts 3 characters. Runs for every way to set a password: creating an account
 * (also the first user), changing it, and the reset link.
 */
export const requirePasswordLength: CollectionBeforeOperationHook = ({
    args,
    operation,
    req,
}) => {
    if (
        operation !== "create" &&
        operation !== "update" &&
        operation !== "resetPassword"
    ) {
        return;
    }

    const password = (args as { data?: { password?: unknown } }).data?.password;

    // Empty means "not changed"; Payload refuses it where a password is needed.
    if (typeof password !== "string" || !password) return;

    if (password.length < MIN_PASSWORD_LENGTH) {
        throw new ValidationError(
            {
                collection: "users",
                errors: [
                    {
                        path: "password",
                        message: message(
                            languageOf(req.user, req.headers),
                            "passwordTooShort",
                            { min: String(MIN_PASSWORD_LENGTH) },
                        ),
                    },
                ],
            },
            req.t,
        );
    }
};

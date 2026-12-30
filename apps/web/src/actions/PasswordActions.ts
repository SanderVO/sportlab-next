"use server";

import { rolesOf } from "@/access/rolesOf";
import { checkCurrentPassword } from "@/collections/Users/hooks/requireCurrentPassword";
import { RolesEnum } from "@/collections/Users/roles";
import { isPublicApiError } from "@/utilities/eventRegistration";
import { message } from "@/utilities/messages";
import { getLessonActionContext, memberOf } from "./lessonActionContext";

export type PasswordResult =
    | { ok: true }
    | {
          ok: false;
          /** The field the error is about, or null for the whole form. */
          field: "currentPassword" | "password" | null;
          error: string;
      };

/** The field and text of a validation error from the users hooks. */
const fieldErrorOf = (error: unknown) => {
    if (!isPublicApiError(error)) return null;

    const { errors } = (error.data ?? {}) as {
        errors?: Array<{ path?: string; message?: string }>;
    };
    const first = Array.isArray(errors) ? errors[0] : undefined;

    return first?.message &&
        (first.path === "currentPassword" || first.path === "password")
        ? { field: first.path, error: first.message }
        : null;
};

/**
 * Changes the signed-in member's password. The rules are the hooks of `users`: the current
 * password, its attempt limit and the minimum length. This session stays, all others end.
 */
export const changePassword = async ({
    currentPassword,
    password,
}: {
    currentPassword: string;
    password: string;
}): Promise<PasswordResult> => {
    const {
        payload,
        user: authUser,
        language,
    } = await getLessonActionContext();
    const user = memberOf(authUser);

    if (!user) {
        return {
            ok: false,
            field: null,
            error: message(language, "notSignedIn"),
        };
    }

    try {
        // An empty password means "not changed" to Payload: that would look like a success.
        if (typeof password !== "string" || !password) {
            throw new TypeError("Missing password");
        }

        // The hook lets admins through, because they manage accounts in the CMS.
        if (rolesOf(user).includes(RolesEnum.ADMIN)) {
            await checkCurrentPassword({
                currentPassword,
                language,
                payload,
                user,
            });
        }

        await payload.update({
            collection: "users",
            id: user.id,
            // `currentPassword` isn't a field: the hook reads it and takes it out.
            data: { password, currentPassword } as { password: string },
            depth: 0,
            overrideAccess: false,
            user,
        });

        return { ok: true };
    } catch (error) {
        const fieldError = fieldErrorOf(error);

        if (fieldError) return { ok: false, ...fieldError };

        // Too many attempts, for example.
        if (isPublicApiError(error)) {
            return { ok: false, field: null, error: error.message };
        }

        payload.logger.error({ err: error, msg: "Changing a password failed" });

        return {
            ok: false,
            field: null,
            error: message(language, "genericError"),
        };
    }
};

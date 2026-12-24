import { isLanguage, type Language } from "@sportlab/i18n";
import { cookies } from "next/headers";
import type { Payload } from "payload";

import type { User } from "@/payload-types";
import { LANGUAGE_COOKIE } from "./memberLanguage";

type Account = Pick<User, "id" | "language">;

/** Saves the language on the account, which the member zone, emails and the app follow. */
export const saveAccountLanguage = async (
    payload: Payload,
    user: Account,
    language: Language,
): Promise<void> => {
    if (user.language === language) return;

    await payload.update({
        collection: "users",
        id: user.id,
        data: { language },
        depth: 0,
        overrideAccess: true,
    });
};

/**
 * Right after signing in: the language chosen on this device goes to the account, so the member
 * zone continues in the language of the login screen. Without a choice the account decides.
 * Never throws: a language that isn't saved must not stop someone from signing in.
 */
export const carryOverChosenLanguage = async (
    payload: Payload,
    user: Account,
): Promise<void> => {
    try {
        const chosen = (await cookies()).get(LANGUAGE_COOKIE)?.value;

        if (isLanguage(chosen)) {
            await saveAccountLanguage(payload, user, chosen);
        }
    } catch (error) {
        payload.logger.error({
            err: error,
            msg: `Could not save the chosen language of user ${user.id}`,
        });
    }
};

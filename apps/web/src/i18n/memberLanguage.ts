import { DEFAULT_LANGUAGE, isLanguage, type Language } from "@sportlab/i18n";
import { cookies } from "next/headers";

import { getMeUser } from "@/utilities/getMeUser";

/**
 * The language chosen on this device, for signed-out screens. Not Payload's `payload-lng`: that is
 * the language of the CMS.
 */
export const LANGUAGE_COOKIE = "sportlab-language";

/**
 * The language of the member zone: the one saved on the account, else the one last chosen on this
 * device, else Dutch. Signing in saves the device's choice on the account (accountLanguage.ts). The browser's language is ignored on purpose: many Dutch members have an
 * English phone.
 */
export const getMemberLanguage = async (): Promise<Language> => {
    const cookieStore = await cookies();

    if (cookieStore.has("payload-token")) {
        const { user } = await getMeUser();

        if (isLanguage(user?.language)) return user.language;
    }

    const chosen = cookieStore.get(LANGUAGE_COOKIE)?.value;

    return isLanguage(chosen) ? chosen : DEFAULT_LANGUAGE;
};

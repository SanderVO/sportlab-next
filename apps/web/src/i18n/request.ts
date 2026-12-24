import { LOCALES, messages, TIME_ZONE } from "@sportlab/i18n";
import { getRequestConfig } from "next-intl/server";

import { getMemberLanguage } from "./memberLanguage";

/** next-intl's settings for the member zone, per request. The language is not in the URL. */
export default getRequestConfig(async () => {
    const language = await getMemberLanguage();

    return {
        locale: LOCALES[language],
        messages: messages[language],
        timeZone: TIME_ZONE,
    };
});

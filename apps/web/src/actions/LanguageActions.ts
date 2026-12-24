"use server";

import configPromise from "@payload-config";
import { isLanguage } from "@sportlab/i18n";
import { cookies, headers } from "next/headers";
import { getPayload } from "payload";

import {
    carryOverChosenLanguage,
    saveAccountLanguage,
} from "@/i18n/accountLanguage";
import { LANGUAGE_COOKIE } from "@/i18n/memberLanguage";

const YEAR = 60 * 60 * 24 * 365;

/**
 * Changes the language of the member zone: on this device, and on the account when someone is signed
 * in, so their emails and the app follow. Setting the cookie also makes Next render the page again.
 */
export async function changeLanguage(formData: FormData): Promise<void> {
    const language = formData.get("language");

    if (!isLanguage(language)) return;

    const payload = await getPayload({ config: configPromise });
    const { user } = await payload.auth({ headers: await headers() });

    if (user?.collection === "users") {
        await saveAccountLanguage(payload, user, language);
    }

    (await cookies()).set({
        name: LANGUAGE_COOKIE,
        value: language,
        httpOnly: true,
        maxAge: YEAR,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
    });
}

/**
 * For sign-ins that don't go through `loginMember`: the reset link, where Payload's REST endpoint
 * sets the auth cookie.
 */
export async function carryOverLanguageAfterReset(): Promise<void> {
    const payload = await getPayload({ config: configPromise });
    const { user } = await payload.auth({ headers: await headers() });

    if (user?.collection === "users") {
        await carryOverChosenLanguage(payload, user);
    }
}

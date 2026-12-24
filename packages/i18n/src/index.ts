import { en } from "./en";
import { nl } from "./nl";

export type Language = "nl" | "en";

export const LANGUAGES: readonly Language[] = ["nl", "en"];

export const DEFAULT_LANGUAGE: Language = "nl";

export const isLanguage = (value: unknown): value is Language =>
    LANGUAGES.some((language) => language === value);

/** The name of each language, in that language. */
export const LANGUAGE_NAMES = {
    nl: "Nederlands",
    en: "English",
} as const satisfies Record<Language, string>;

/** The locale for `Intl` and next-intl/use-intl. British English: "Tuesday 20 October", 24-hour clock. */
export const LOCALES = {
    nl: "nl-NL",
    en: "en-GB",
} as const satisfies Record<Language, string>;

export type Locale = (typeof LOCALES)[Language];

export const languageOfLocale = (locale: Locale): Language =>
    locale === LOCALES.en ? "en" : "nl";

/** Dates and times are always the gym's, wherever the member is. */
export const TIME_ZONE = "Europe/Amsterdam";

/** Dutch is the source: its keys and variables are what `t()` accepts. */
export type Messages = typeof nl;

// Dutch types every message as its exact text, so `t()` can check the variables. `en.ts` checks that
// English has the same keys; its texts differ, hence the cast.
export const messages: Record<Language, Messages> = {
    nl,
    en: en as unknown as Messages,
};

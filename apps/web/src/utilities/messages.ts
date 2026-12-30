/**
 * Messages the system sends back to people, in Dutch and English.
 *
 * - Messages and texts in Payload itself (the CMS and its validation errors) use Payload's own
 *   language: the one chosen in the CMS, a cookie of the current browser, else the browser's
 *   language. This applies to the current session and browser only.
 * - Everything members get (booking refusals, the member actions, emails) uses the language saved
 *   on the user. It is always set, Dutch by default. Someone without an account gets Dutch.
 * - Staff (admins, editors, coaches) work in Payload, so the messages they trigger there follow
 *   Payload's language. In the member zone they are members too: its actions leave out the request
 *   headers, so they get the language saved on their account.
 */

import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import {
    DEFAULT_LANGUAGE,
    isLanguage,
    LOCALES,
    messages,
    TIME_ZONE,
    type Language,
} from "@sportlab/i18n";

export type { Language };

/** The language of the request: the Payload language cookie, else the browser's preferred language. */
export const requestLanguage = (
    headers: Headers | null | undefined,
): Language | null => {
    if (!headers) return null;

    const cookie = headers
        .get("cookie")
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith("payload-lng="))
        ?.slice("payload-lng=".length);

    if (isLanguage(cookie)) return cookie;

    const preferred = headers
        .get("accept-language")
        ?.split(",")[0]
        ?.trim()
        .slice(0, 2)
        .toLowerCase();

    return isLanguage(preferred) ? preferred : null;
};

/**
 * The language to answer someone in. Staff get Payload's language, because they work in the CMS;
 * everyone else gets the language saved on their account, else Dutch.
 */
export const languageOf = (
    user: unknown,
    headers?: Headers | null,
): Language => {
    // `req.user` can also be an MCP API key document, which has no language.
    const saved =
        user && typeof user === "object" && "language" in user
            ? user.language
            : null;
    const savedLanguage = isLanguage(saved) ? saved : DEFAULT_LANGUAGE;
    const roles = rolesOf(user);
    const isStaff =
        roles.includes(RolesEnum.ADMIN) ||
        roles.includes(RolesEnum.EDITOR) ||
        roles.includes(RolesEnum.COACH);

    return isStaff
        ? (requestLanguage(headers) ?? savedLanguage)
        : savedLanguage;
};

/** The language of the admin screen, for messages meant for staff. */
export const adminLanguage = (headers?: Headers | null): Language =>
    requestLanguage(headers) ?? DEFAULT_LANGUAGE;

/** Messages only the website's forms and the CMS use. What members and the app see is in @sportlab/i18n. */
const websiteCatalog = {
    turnstileUnavailable: {
        nl: "Formulier tijdelijk niet beschikbaar.",
        en: "The form is temporarily unavailable.",
    },
    turnstileRequired: {
        nl: "Bevestig dat je geen robot bent.",
        en: "Please confirm that you're not a robot.",
    },
    turnstileFailed: {
        nl: "Verificatie mislukt, probeer het opnieuw.",
        en: "Verification failed, please try again.",
    },
    subscriptionOfOtherMember: {
        nl: "Dit abonnement hoort bij een ander lid.",
        en: "This subscription belongs to another member.",
    },
    priceOfOtherPlan: {
        nl: "Dit tarief hoort bij een ander abonnementplan.",
        en: "This price belongs to another subscription plan.",
    },
    planHasMembers: {
        nl: "Dit plan is nog aan leden gekoppeld. Zet het plan op inactief in plaats van het te verwijderen.",
        en: "This plan is still linked to members. Set the plan to inactive instead of deleting it.",
    },
    planHasPrices: {
        nl: "Dit plan heeft nog tarieven. Zet het plan op inactief in plaats van het te verwijderen.",
        en: "This plan still has prices. Set the plan to inactive instead of deleting it.",
    },
    priceInUse: {
        nl: "Dit tarief is nog gekoppeld aan een abonnement of is het huidige tarief van een plan. Zet het tarief op inactief in plaats van het te verwijderen.",
        en: "This price is still linked to a subscription or is a plan's current price. Set the price to inactive instead of deleting it.",
    },
    eventEndsBeforeStart: {
        nl: "De einddatum moet gelijk zijn aan of na de startdatum liggen.",
        en: "The end date must be the same as or after the start date.",
    },
    signupClosesBeforeOpen: {
        nl: "Inschrijven sluiten moet na het openen liggen.",
        en: "Sign-up must close after it opens.",
    },
    eventFull: {
        nl: "Dit evenement is vol.",
        en: "This event is full.",
    },
    eventSpotsAvailable: {
        nl: "Er zijn nog plekken vrij. Je kunt je gewoon inschrijven.",
        en: "There are still spots. You can sign up right away.",
    },
    eventNoSpotYet: {
        nl: "Er is nog geen plek voor je vrijgekomen.",
        en: "No spot has opened up for you yet.",
    },
    eventAlreadyRegistered: {
        nl: "Je bent al ingeschreven voor dit evenement.",
        en: "You're already registered for this event.",
    },
    eventNotOnWaitlist: {
        nl: "Je staat niet op de wachtlijst voor dit evenement.",
        en: "You aren't on the waitlist for this event.",
    },
    eventRegistrationIdentity: {
        nl: "Vul een gebruiker in of de voornaam, achternaam en het e-mailadres van de gast.",
        en: "Provide a user, or the guest's first name, last name and email address.",
    },
    eventsPageSlugLocked: {
        nl: "De slug van deze pagina kan niet worden gewijzigd: de evenementpagina's staan eronder (/evenementen/...).",
        en: "The slug of this page cannot be changed: the event pages live under it (/evenementen/...).",
    },
    eventNotFound: {
        nl: "Dit evenement bestaat niet.",
        en: "This event doesn't exist.",
    },
    eventSignupDisabled: {
        nl: "Inschrijven voor dit evenement is niet mogelijk.",
        en: "Sign-up for this event is not available.",
    },
    eventSignupNotOpenYet: {
        nl: "Inschrijven voor dit evenement is nog niet geopend.",
        en: "Sign-up for this event hasn't opened yet.",
    },
    eventSignupClosed: {
        nl: "Inschrijven voor dit evenement is gesloten.",
        en: "Sign-up for this event is closed.",
    },
    eventSignupInvalidName: {
        nl: "Vul een geldige naam in van maximaal 60 tekens, zonder tekens als <, > of /.",
        en: "Enter a valid name of up to 60 characters, without characters like <, > or /.",
    },
    eventSignupInvalidEmail: {
        nl: "Vul een geldig e-mailadres in.",
        en: "Enter a valid email address.",
    },
    eventSignupInvalidRequest: {
        nl: "De aanvraag is ongeldig.",
        en: "The request is invalid.",
    },
    eventSignupTooManyRequests: {
        nl: "Te veel inschrijvingen. Probeer het later opnieuw.",
        en: "Too many sign-ups. Try again later.",
    },
    eventNotRegistered: {
        nl: "Je bent niet ingeschreven voor dit evenement.",
        en: "You aren't registered for this event.",
    },
    eventCancelInvalid: {
        nl: "Deze afmeldlink is niet geldig.",
        en: "This cancellation link isn't valid.",
    },
    eventCancelClosed: {
        nl: "Het evenement is al begonnen. Afmelden is niet meer mogelijk.",
        en: "The event has already started. You can no longer cancel.",
    },
    eventCancelAttended: {
        nl: "Je staat als aanwezig geregistreerd en kunt je niet meer afmelden.",
        en: "You're marked as attended, so you can no longer cancel.",
    },
    eventCancelAnonymized: {
        nl: "Deze inschrijving is niet meer te wijzigen.",
        en: "This registration can no longer be changed.",
    },
} as const satisfies Record<string, Record<Language, string>>;

const serverMessages = (language: Language) => ({
    genericError: messages[language].common.genericError,
    ...messages[language].server,
});

const isWebsiteKey = (key: MessageKey): key is keyof typeof websiteCatalog =>
    key in websiteCatalog;

export type MessageKey =
    | keyof ReturnType<typeof serverMessages>
    | keyof typeof websiteCatalog;

export const message = (
    language: Language,
    key: MessageKey,
    vars?: Record<string, string>,
): string =>
    Object.entries(vars ?? {}).reduce<string>(
        (text, [name, value]) => text.replaceAll(`{${name}}`, value),
        isWebsiteKey(key)
            ? websiteCatalog[key][language]
            : serverMessages(language)[key],
    );

/** The month or week a credit refusal is about: "november" / "de week van 9 november". */
export const creditPeriodLabel = (
    language: Language,
    creditType: "group" | "pt",
    periodStart: Date,
): string => {
    const format = (options: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat(LOCALES[language], {
            timeZone: TIME_ZONE,
            ...options,
        }).format(periodStart);

    if (creditType === "group") {
        return language === "nl"
            ? format({ month: "long" })
            : format({ month: "long" }).replace(/^./, (c) => c.toUpperCase());
    }

    const day = format({ day: "numeric", month: "long" });

    return language === "nl" ? `de week van ${day}` : `the week of ${day}`;
};

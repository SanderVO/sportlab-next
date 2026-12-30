/**
 * Dutch interface texts, and the source of the keys: `en.ts` must have the same ones.
 * ICU message syntax: "{name}", "{count, plural, one {# plek} other {# plekken}}".
 */
export const nl = {
    common: {
        memberZone: "Ledenomgeving",
        genericError: "Er ging iets mis. Probeer het opnieuw.",
        busy: "Bezig…",
        email: "E-mailadres",
        emailPlaceholder: "naam@voorbeeld.nl",
        password: "Wachtwoord",
        showPassword: "Wachtwoord tonen",
        hidePassword: "Wachtwoord verbergen",
        backToLogin: "Terug naar inloggen",
        language: "Taal",
        comingSoon: "Binnenkort",
    },
    nav: {
        home: "Overzicht",
        lessons: "Lessen",
        events: "Events",
        progress: "Voortgang",
        me: "Ik",
        bookLesson: "Les boeken",
    },
    auth: {
        photoAlt: "Sporters geven elkaar een high five na de training",
        invalidEmail: "Vul een geldig e-mailadres in.",
        tooManyRequests:
            "Te veel aanvragen. Probeer het over een kwartier opnieuw.",
    },
    login: {
        pageTitle: "Inloggen",
        title: "Welkom terug.",
        intro: "Log in om lessen te boeken en je voortgang te zien.",
        forgotPassword: "Wachtwoord vergeten?",
        remember: "Ingelogd blijven",
        submit: "Inloggen",
        submitting: "Bezig met inloggen…",
        wrongCredentials:
            "Dit e-mailadres en wachtwoord horen niet bij elkaar.",
        tooManyAttempts:
            "Te veel pogingen. Probeer het over een kwartier opnieuw.",
        notAMember: "Nog geen lid?",
        accountIsCreated: "Je account wordt aangemaakt zodra je lid wordt.",
        freeTrial: "Plan je gratis proefles →",
        neverLoggedIn: "Wel lid, maar nog nooit ingelogd?",
        activate: "Activeer je account",
    },
    forgotPassword: {
        pageTitle: "Wachtwoord vergeten",
        title: "Wachtwoord vergeten?",
        intro: "Vul je e-mailadres in. We sturen je een link om een nieuw wachtwoord te kiezen.",
        submit: "Stuur me een link",
        sent: "Als dit e-mailadres bij ons bekend is, staat er zo een link in je inbox. Geen mail? Kijk ook even in je spam.",
    },
    register: {
        pageTitle: "Account activeren",
        title: "Account activeren.",
        intro: "Je account staat klaar zodra je lid bent. Vul het e-mailadres in dat je bij ons gebruikt, dan sturen we je een link om je wachtwoord te kiezen.",
        submit: "Activeer mijn account",
        sent: "Als je lid bent met dit e-mailadres, staat er zo een link in je inbox om je wachtwoord te kiezen. Geen mail? Kijk ook even in je spam, of vraag het aan de balie.",
    },
    resetPassword: {
        pageTitle: "Nieuw wachtwoord",
        title: "Kies een wachtwoord.",
        intro: "Minimaal {min} tekens. Daarna ben je meteen ingelogd.",
        newPassword: "Nieuw wachtwoord",
        repeatPassword: "Herhaal wachtwoord",
        submit: "Wachtwoord opslaan",
        tooShort: "Kies een wachtwoord van minimaal {min} tekens.",
        notTheSame: "De wachtwoorden zijn niet hetzelfde.",
        expired:
            "Deze link is verlopen of al gebruikt. <link>Vraag een nieuwe aan</link>",
        brokenLinkTitle: "Deze link werkt niet.",
        brokenLinkIntro:
            "De link is onvolledig of al gebruikt. Vraag een nieuwe aan, dan sturen we hem opnieuw.",
        requestNewLink: "Nieuwe link aanvragen",
    },
    home: {
        greeting:
            "{daypart, select, morning {Goedemorgen} afternoon {Goedemiddag} other {Goedenavond}}, {name}.",
        greetingWithoutName:
            "{daypart, select, morning {Goedemorgen} afternoon {Goedemiddag} other {Goedenavond}}.",
        comingSoon:
            "Hier zie je straks je volgende les, je programma en de lessen van deze week.",
    },
    lessons: {
        comingSoon:
            "Hier zie je straks het rooster, je credits en de lessen waarvoor je bent ingeschreven.",
    },
    events: {
        comingSoon:
            "Hier zie je straks de events waarvoor je je kunt inschrijven.",
    },
    progress: {
        comingSoon:
            "Hier zie je straks je metingen, gevolgde lessen en je logboek.",
    },
    me: {
        account: "Account",
        name: "Naam",
        languageHint: "Ook voor de e-mails die je van ons krijgt.",
        logout: "Uitloggen",
        loggingOut: "Bezig met uitloggen…",
        logoutFailed: "Uitloggen lukte niet. Probeer het opnieuw.",
    },
    /**
     * Answers the server sends to members (apps/web/src/utilities/messages.ts). It fills in the
     * variables itself, so only plain "{variables}" here: no plurals, selects or tags.
     */
    server: {
        notSignedIn: "Je bent niet ingelogd.",
        lessonNotFound: "Deze les bestaat niet.",
        lessonOver: "Deze les is al afgelopen.",
        lessonStarted: "Deze les is al begonnen.",
        lessonCancelled: "Deze les gaat niet door.",
        lessonClosed: "Je kunt deze les niet zelf boeken. Vraag het je coach.",
        notEnrolled: "Je bent niet ingeschreven voor deze les.",
        cannotChangeEnrollment: "Je kunt deze inschrijving niet meer wijzigen.",
        spotsAvailable: "Er zijn nog plekken beschikbaar in deze les.",
        alreadyOnWaitlist: "Je staat al op de wachtlijst.",
        alreadyEnrolled: "Je bent al ingeschreven voor deze les.",
        noSpotYet: "Er is nog geen plek voor je vrijgekomen.",
        cannotJoinWaitlist:
            "Je kunt deze inschrijving niet meer op de wachtlijst zetten.",
        lessonFull: "Deze les is vol. Je kunt je op de wachtlijst zetten.",
        notInSubscription: "Dit zit niet in je abonnement.",
        subscriptionInactive: "Je abonnement is niet actief.",
        noGroupCredits: "Je hebt geen groepscredits meer voor {period}.",
        noPtCredits: "Je hebt geen PT-credits meer voor {period}.",
        tooManyAttempts:
            "Te veel pogingen. Probeer het over een kwartier opnieuw.",
        passwordTooShort: "Kies een wachtwoord van minimaal {min} tekens.",
        currentPassword: "Huidig wachtwoord",
        currentPasswordRequired: "Vul je huidige wachtwoord in.",
        currentPasswordWrong: "Dit is niet je huidige wachtwoord.",
    },
} as const;

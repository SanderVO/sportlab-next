import type { nl } from "./nl";

/** The same keys as Dutch, with any text. */
type Translation<T> = {
    readonly [Key in keyof T]: T[Key] extends string
        ? string
        : Translation<T[Key]>;
};

/** English (British) interface texts. */
export const en = {
    common: {
        memberZone: "Member area",
        genericError: "Something went wrong. Please try again.",
        busy: "One moment…",
        email: "Email address",
        emailPlaceholder: "name@example.com",
        password: "Password",
        showPassword: "Show password",
        hidePassword: "Hide password",
        backToLogin: "Back to log in",
        language: "Language",
        comingSoon: "Coming soon",
    },
    nav: {
        home: "Overview",
        lessons: "Lessons",
        events: "Events",
        progress: "Progress",
        me: "Me",
        bookLesson: "Book a lesson",
    },
    auth: {
        photoAlt: "Athletes high-five each other after training",
        invalidEmail: "Enter a valid email address.",
        tooManyRequests: "Too many requests. Try again in fifteen minutes.",
    },
    login: {
        pageTitle: "Log in",
        title: "Welcome back.",
        intro: "Log in to book lessons and see your progress.",
        forgotPassword: "Forgot your password?",
        remember: "Stay logged in",
        submit: "Log in",
        submitting: "Logging in…",
        wrongCredentials: "This email address and password don't match.",
        tooManyAttempts: "Too many attempts. Try again in fifteen minutes.",
        notAMember: "Not a member yet?",
        accountIsCreated: "We create your account when you become a member.",
        freeTrial: "Book your free trial lesson →",
        neverLoggedIn: "Already a member, but never logged in?",
        activate: "Activate your account",
    },
    forgotPassword: {
        pageTitle: "Forgot password",
        title: "Forgot your password?",
        intro: "Enter your email address. We'll send you a link to choose a new password.",
        submit: "Send me a link",
        sent: "If we know this email address, you'll find a link in your inbox shortly. No email? Check your spam folder too.",
    },
    register: {
        pageTitle: "Activate account",
        title: "Activate your account.",
        intro: "Your account is ready as soon as you're a member. Enter the email address you use with us and we'll send you a link to choose your password.",
        submit: "Activate my account",
        sent: "If you're a member with this email address, you'll find a link to choose your password in your inbox shortly. No email? Check your spam folder too, or ask at the front desk.",
    },
    resetPassword: {
        pageTitle: "New password",
        title: "Choose a password.",
        intro: "At least {min} characters. You'll be logged in right away.",
        newPassword: "New password",
        repeatPassword: "Repeat password",
        submit: "Save password",
        tooShort: "Choose a password of at least {min} characters.",
        notTheSame: "The passwords aren't the same.",
        expired:
            "This link has expired or has already been used. <link>Request a new one</link>",
        brokenLinkTitle: "This link doesn't work.",
        brokenLinkIntro:
            "The link is incomplete or has already been used. Request a new one and we'll send it again.",
        requestNewLink: "Request a new link",
    },
    home: {
        greeting:
            "{daypart, select, morning {Good morning} afternoon {Good afternoon} other {Good evening}}, {name}.",
        greetingWithoutName:
            "{daypart, select, morning {Good morning} afternoon {Good afternoon} other {Good evening}}.",
        comingSoon:
            "Soon you'll see your next lesson, your programme and this week's lessons here.",
    },
    lessons: {
        comingSoon:
            "Soon you'll see the timetable, your credits and the lessons you're booked into here.",
    },
    events: {
        comingSoon: "Soon you'll see the events you can sign up for here.",
    },
    progress: {
        comingSoon:
            "Soon you'll see your measurements, the lessons you took and your logbook here.",
    },
    me: {
        account: "Account",
        name: "Name",
        languageHint: "Also used for the emails we send you.",
        logout: "Log out",
        loggingOut: "Logging out…",
        logoutFailed: "Logging out didn't work. Please try again.",
    },
    server: {
        notSignedIn: "You're not signed in.",
        lessonNotFound: "This lesson doesn't exist.",
        lessonOver: "This lesson has already ended.",
        lessonStarted: "This lesson has already started.",
        lessonCancelled: "This lesson isn't going ahead.",
        lessonClosed: "You can't book this lesson yourself. Ask your coach.",
        notEnrolled: "You're not enrolled in this lesson.",
        cannotChangeEnrollment: "You can't change this booking anymore.",
        spotsAvailable: "There are still spots available in this lesson.",
        alreadyOnWaitlist: "You're already on the waitlist.",
        alreadyEnrolled: "You're already enrolled in this lesson.",
        noSpotYet: "No spot has opened up for you yet.",
        cannotJoinWaitlist:
            "You can't move this booking to the waitlist anymore.",
        lessonFull: "This lesson is full. You can join the waitlist.",
        notInSubscription: "This isn't included in your subscription.",
        subscriptionInactive: "Your subscription isn't active.",
        noGroupCredits: "You have no group credits left for {period}.",
        noPtCredits: "You have no PT credits left for {period}.",
        tooManyAttempts: "Too many attempts. Try again in fifteen minutes.",
        passwordTooShort: "Choose a password of at least {min} characters.",
        currentPassword: "Current password",
        currentPasswordRequired: "Enter your current password.",
        currentPasswordWrong: "This isn't your current password.",
    },
} as const satisfies Translation<typeof nl>;

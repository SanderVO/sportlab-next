/** The sentence under "Je abonnement is niet actief." for a subscription status, in `lessons`. */
export const inactiveTextKey = (status: string | null) => {
    switch (status) {
        case "past_due":
        case "unpaid":
            return "credits.inactivePayment";
        case "paused":
            return "credits.inactivePaused";
        case "incomplete":
        case "incomplete_expired":
            return "credits.inactiveIncomplete";
        default:
            return "credits.inactiveEnded";
    }
};

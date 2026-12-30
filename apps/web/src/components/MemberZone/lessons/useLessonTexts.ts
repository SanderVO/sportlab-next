import { useFormatter, useTranslations } from "next-intl";

import type { MemberLesson } from "@/memberZone/lessons";
import { creditTypeForLessonType } from "@/utilities/creditPeriod";
import type { CreditRefusal } from "@/utilities/bookingRules";

const FREE_CANCELLATION_MS = 5 * 60 * 1000;

/**
 * The words for a lesson, the same in the cards, the lists and on the detail page. Works in
 * server components (not async ones) and in client components.
 */
export const useLessonTexts = (lesson: MemberLesson) => {
    const t = useTranslations("lessons");
    const format = useFormatter();
    const time = (date: Date | string) =>
        format.dateTime(new Date(date), { hour: "2-digit", minute: "2-digit" });

    const creditType = creditTypeForLessonType(lesson.type);
    const names = lesson.coaches
        .map((coach) => coach.firstName)
        .filter(Boolean);
    const freeCancelTime = time(
        new Date(new Date(lesson.startDate).getTime() - FREE_CANCELLATION_MS),
    );

    const refusal = (reason: CreditRefusal): string => {
        if (reason === "notInSubscription") {
            return t("booking.notInSubscription");
        }
        if (reason === "subscriptionInactive") {
            return t("booking.subscriptionInactive");
        }

        return creditType === "pt"
            ? t("booking.noPtCredits")
            : t("booking.noGroupCredits");
    };

    /** The spots line under the title, or null when the state needs none. */
    const spots = (): string | null => {
        switch (lesson.state.kind) {
            case "enrolled":
                return lesson.state.canCancel
                    ? t("booking.freeCancelUntil", { time: freeCancelTime })
                    : null;
            case "spotOffered":
                return t("booking.spotForYou");
            case "waitlisted":
                return t("booking.fullYourPlace", {
                    place: lesson.waitlistPlace ?? 1,
                });
            case "full":
                return lesson.waitlistCount > 0
                    ? t("booking.fullWaiting", {
                          count: String(lesson.waitlistCount),
                      })
                    : t("booking.full");
            case "open":
            case "refused":
            case "ownLesson":
                return lesson.freeSpots === null || lesson.spots === null
                    ? t("booking.noLimit")
                    : t("booking.spotsFree", {
                          free: String(lesson.freeSpots),
                          total: lesson.spots,
                      });
            default:
                return null;
        }
    };

    return {
        /** "Groepsles" */
        type: t(`types.${lesson.type}`),
        /** "18:30" */
        start: time(lesson.startDate),
        /** "19:30", null without an end. */
        end: lesson.endDate ? time(lesson.endDate) : null,
        /** "Noor", "Noor, Jesse", or null. */
        coaches: names.length > 0 ? names.join(", ") : null,
        /** "1 groepscredit", "1 PT-credit" or "geen credit nodig". */
        cost:
            creditType === "group"
                ? t("booking.groupCredits", { count: 1 })
                : creditType === "pt"
                  ? t("booking.ptCredits", { count: 1 })
                  : t("booking.noCreditNeeded"),
        creditType,
        spots: spots(),
        /** Start minus 5 minutes: "18:25". */
        freeCancelTime,
        /** "Wachtlijst · 2e" */
        waitlistTag: t("booking.waitlistTag", {
            place: lesson.waitlistPlace ?? 1,
        }),
        /** The disabled button's words for a refusal: "Geen groepscredits". */
        refusal,
    };
};

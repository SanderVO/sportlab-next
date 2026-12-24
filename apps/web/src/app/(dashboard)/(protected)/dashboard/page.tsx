import { TIME_ZONE } from "@sportlab/i18n";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("home") };
}

/** The part of the day in the gym's time zone, for the greeting. */
function daypartOf(now: Date) {
    const hour = Number(
        new Intl.DateTimeFormat("nl-NL", {
            hour: "numeric",
            hourCycle: "h23",
            timeZone: TIME_ZONE,
        }).format(now),
    );

    if (hour < 12) return "morning";
    if (hour < 18) return "afternoon";
    return "evening";
}

export default async function DashboardPage() {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });

    const t = await getTranslations("home");
    const format = await getFormatter();
    const now = new Date();
    const date = format.dateTime(now, {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    const daypart = daypartOf(now);
    const firstName = user.firstName?.trim();

    return (
        <>
            <PageHeading
                eyebrow={date}
                title={
                    firstName
                        ? t("greeting", { daypart, name: firstName })
                        : t("greetingWithoutName", { daypart })
                }
            />

            <ComingSoon>{t("comingSoon")}</ComingSoon>
        </>
    );
}

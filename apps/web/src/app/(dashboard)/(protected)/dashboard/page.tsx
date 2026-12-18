import type { Metadata } from "next";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";

export const metadata: Metadata = { title: "Overzicht" };

const TIME_ZONE = "Europe/Amsterdam";

/** goedemorgen / goedemiddag / goedenavond, in the gym's time zone. */
function greeting(now: Date) {
    const hour = Number(
        new Intl.DateTimeFormat("nl-NL", {
            hour: "numeric",
            hourCycle: "h23",
            timeZone: TIME_ZONE,
        }).format(now),
    );

    if (hour < 12) return "Goedemorgen";
    if (hour < 18) return "Goedemiddag";
    return "Goedenavond";
}

export default async function DashboardPage() {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });

    const now = new Date();
    const date = new Intl.DateTimeFormat("nl-NL", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: TIME_ZONE,
    }).format(now);
    const firstName = user.firstName?.trim();

    return (
        <>
            <PageHeading
                eyebrow={date}
                title={`${greeting(now)}${firstName ? `, ${firstName}` : ""}.`}
            />

            <ComingSoon what="je volgende les, je programma en de lessen van deze week" />
        </>
    );
}

import type { Metadata } from "next";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage() {
    // The layout does not run again when a member moves between pages.
    await getMeUser({ nullUserRedirect: "/login" });

    return (
        <>
            <PageHeading title="Events" />
            <ComingSoon what="de events waarvoor je je kunt inschrijven" />
        </>
    );
}

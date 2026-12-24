import type { Metadata } from "next";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";

export const metadata: Metadata = { title: "Lessen" };

export default async function LessenPage() {
    // The layout does not run again when a member moves between pages.
    await getMeUser({ nullUserRedirect: "/login" });

    return (
        <>
            <PageHeading title="Lessen" />
            <ComingSoon what="het rooster, je credits en de lessen waarvoor je bent ingeschreven" />
        </>
    );
}

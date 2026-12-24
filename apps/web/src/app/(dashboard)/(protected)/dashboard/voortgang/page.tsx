import type { Metadata } from "next";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";

export const metadata: Metadata = { title: "Voortgang" };

export default async function VoortgangPage() {
    // The layout does not run again when a member moves between pages.
    await getMeUser({ nullUserRedirect: "/login" });

    return (
        <>
            <PageHeading title="Voortgang" />
            <ComingSoon what="je metingen, gevolgde lessen en je logboek" />
        </>
    );
}

import type { Metadata } from "next";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";

export const metadata: Metadata = { title: "Voortgang" };

export default function VoortgangPage() {
    return (
        <>
            <PageHeading title="Voortgang" />
            <ComingSoon what="je metingen, gevolgde lessen en je logboek" />
        </>
    );
}

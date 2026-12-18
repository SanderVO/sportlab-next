import type { Metadata } from "next";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";

export const metadata: Metadata = { title: "Lessen" };

export default function LessenPage() {
    return (
        <>
            <PageHeading title="Lessen" />
            <ComingSoon what="het rooster, je credits en de lessen waarvoor je bent ingeschreven" />
        </>
    );
}

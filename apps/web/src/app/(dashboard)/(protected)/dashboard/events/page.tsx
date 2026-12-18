import type { Metadata } from "next";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";

export const metadata: Metadata = { title: "Events" };

export default function EventsPage() {
    return (
        <>
            <PageHeading title="Events" />
            <ComingSoon what="de events waarvoor je je kunt inschrijven" />
        </>
    );
}

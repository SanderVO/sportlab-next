import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ComingSoon, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("progress") };
}

export default async function VoortgangPage() {
    // The layout does not run again when a member moves between pages.
    await getMeUser({ nullUserRedirect: "/login" });

    const t = await getTranslations();

    return (
        <>
            <PageHeading title={t("nav.progress")} />
            <ComingSoon>{t("progress.comingSoon")}</ComingSoon>
        </>
    );
}

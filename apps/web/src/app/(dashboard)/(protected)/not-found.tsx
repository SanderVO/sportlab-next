import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { PageHeading } from "@/components/MemberZone/Page";
import { buttonClasses } from "@/components/MemberZone/styles";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("notFound");

    return { title: t("pageTitle") };
}

/** The 404 of the member zone, inside its header and navigation. */
export default async function MemberZoneNotFound() {
    const t = await getTranslations("notFound");

    return (
        <>
            <PageHeading title={t("title")} intro={t("text")} />
            {/* Ink: the header has the orange action. */}
            <Link
                href="/dashboard"
                className={buttonClasses("ink", "self-start")}
            >
                {t("toHome")}
            </Link>
        </>
    );
}

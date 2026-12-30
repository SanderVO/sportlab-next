import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { BackLink } from "@/components/MemberZone/BackLink";
import { PasswordForm } from "@/components/MemberZone/me/PasswordForm";
import { Card, PageHeading } from "@/components/MemberZone/Page";
import { ME_PATH } from "@/memberZone/paths";
import { getMeUser } from "@/utilities/getMeUser";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("me");

    return { title: t("passwordTitle") };
}

export default async function PasswordPage() {
    await getMeUser({ nullUserRedirect: "/login" });

    const t = await getTranslations();

    return (
        <>
            <BackLink href={ME_PATH}>{t("nav.me")}</BackLink>
            <PageHeading title={t("me.passwordTitle")} />
            <div className="w-full max-w-140">
                <Card>
                    <PasswordForm />
                </Card>
            </div>
        </>
    );
}

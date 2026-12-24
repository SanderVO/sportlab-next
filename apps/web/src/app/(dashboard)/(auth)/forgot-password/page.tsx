import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { EmailLinkForm } from "@/components/MemberZone/EmailLinkForm";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("forgotPassword");

    return { title: t("pageTitle") };
}

export default async function ForgotPasswordPage() {
    const t = await getTranslations("forgotPassword");

    return (
        <AuthShell title={t("title")} intro={t("intro")}>
            <EmailLinkForm submitLabel={t("submit")} sentMessage={t("sent")} />
        </AuthShell>
    );
}

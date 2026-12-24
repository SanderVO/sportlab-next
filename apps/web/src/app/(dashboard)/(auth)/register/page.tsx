import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { EmailLinkForm } from "@/components/MemberZone/EmailLinkForm";
import { getMeUser } from "@/utilities/getMeUser";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("register");

    return { title: t("pageTitle") };
}

// Accounts are created when someone becomes a member (users.create is admin-only).
// Members who never chose a password activate their account here: they get the
// set-password link from Payload's forgot-password flow.
export default async function RegisterPage() {
    await getMeUser({ validUserRedirect: "/dashboard" });

    const t = await getTranslations("register");

    return (
        <AuthShell title={t("title")} intro={t("intro")}>
            <EmailLinkForm submitLabel={t("submit")} sentMessage={t("sent")} />
        </AuthShell>
    );
}

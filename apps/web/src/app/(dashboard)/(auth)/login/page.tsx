import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { getMeUser } from "@/utilities/getMeUser";
import LoginForm from "./LoginForm";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("login");

    return { title: t("pageTitle") };
}

export default async function LoginPage() {
    // Already signed in: straight to the member zone.
    await getMeUser({ validUserRedirect: "/dashboard" });

    const t = await getTranslations("login");

    return (
        <AuthShell title={t("title")} intro={t("intro")}>
            <LoginForm />
        </AuthShell>
    );
}

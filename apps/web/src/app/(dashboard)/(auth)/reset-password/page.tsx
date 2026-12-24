import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { submitButtonClasses } from "@/components/MemberZone/styles";
import { MIN_PASSWORD_LENGTH } from "@/utilities/passwordPolicy";
import ResetPasswordForm from "./ResetPasswordForm";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("resetPassword");

    return { title: t("pageTitle") };
}

export default async function ResetPasswordPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const { token } = await searchParams;
    const t = await getTranslations("resetPassword");

    if (typeof token !== "string" || !token) {
        return (
            <AuthShell
                title={t("brokenLinkTitle")}
                intro={t("brokenLinkIntro")}
            >
                <Link href="/forgot-password" className={submitButtonClasses()}>
                    {t("requestNewLink")}
                </Link>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title={t("title")}
            intro={t("intro", { min: String(MIN_PASSWORD_LENGTH) })}
        >
            <ResetPasswordForm token={token} />
        </AuthShell>
    );
}

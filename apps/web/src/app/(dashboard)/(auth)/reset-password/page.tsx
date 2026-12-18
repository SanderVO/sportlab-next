import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { submitButtonClasses } from "@/components/MemberZone/styles";
import ResetPasswordForm from "./ResetPasswordForm";

export const metadata: Metadata = { title: "Nieuw wachtwoord" };

export default async function ResetPasswordPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const { token } = await searchParams;

    if (typeof token !== "string" || !token) {
        return (
            <AuthShell
                title="Deze link werkt niet."
                intro="De link is onvolledig of al gebruikt. Vraag een nieuwe aan, dan sturen we hem opnieuw."
            >
                <Link href="/forgot-password" className={submitButtonClasses()}>
                    Nieuwe link aanvragen
                </Link>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title="Kies een wachtwoord."
            intro="Minimaal 8 tekens. Daarna ben je meteen ingelogd."
        >
            <ResetPasswordForm token={token} />
        </AuthShell>
    );
}

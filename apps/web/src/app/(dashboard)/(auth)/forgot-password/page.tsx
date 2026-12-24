import type { Metadata } from "next";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { EmailLinkForm } from "@/components/MemberZone/EmailLinkForm";

export const metadata: Metadata = { title: "Wachtwoord vergeten" };

export default function ForgotPasswordPage() {
    return (
        <AuthShell
            title="Wachtwoord vergeten?"
            intro="Vul je e-mailadres in. We sturen je een link om een nieuw wachtwoord te kiezen."
        >
            <EmailLinkForm
                submitLabel="Stuur me een link"
                sentMessage="Als dit e-mailadres bij ons bekend is, staat er zo een link in je inbox. Geen mail? Kijk ook even in je spam."
            />
        </AuthShell>
    );
}

import type { Metadata } from "next";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { EmailLinkForm } from "@/components/MemberZone/EmailLinkForm";
import { getMeUser } from "@/utilities/getMeUser";

export const metadata: Metadata = { title: "Account activeren" };

// Accounts are created when someone becomes a member (users.create is admin-only).
// Members who never chose a password activate their account here: they get the
// set-password link from Payload's forgot-password flow.
export default async function RegisterPage() {
    await getMeUser({ validUserRedirect: "/dashboard" });

    return (
        <AuthShell
            title="Account activeren."
            intro="Je account staat klaar zodra je lid bent. Vul het e-mailadres in dat je bij ons gebruikt, dan sturen we je een link om je wachtwoord te kiezen."
        >
            <EmailLinkForm
                submitLabel="Activeer mijn account"
                sentMessage="Als je lid bent met dit e-mailadres, staat er zo een link in je inbox om je wachtwoord te kiezen. Geen mail? Kijk ook even in je spam, of vraag het aan de balie."
            />
        </AuthShell>
    );
}

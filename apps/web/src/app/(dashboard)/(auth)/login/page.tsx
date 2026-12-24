import type { Metadata } from "next";

import { AuthShell } from "@/components/MemberZone/AuthShell";
import { getMeUser } from "@/utilities/getMeUser";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Inloggen" };

export default async function LoginPage() {
    // Already signed in: straight to the member zone.
    await getMeUser({ validUserRedirect: "/dashboard" });

    return (
        <AuthShell
            title="Welkom terug."
            intro="Log in om lessen te boeken en je voortgang te zien."
        >
            <LoginForm />
        </AuthShell>
    );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { loginMember } from "@/actions/MemberAuthActions";
import { GENERIC_ERROR } from "@/components/MemberZone/authApi";
import { PROEFLES_URL } from "@/components/MemberZone/config";
import {
    Checkbox,
    FormError,
    PasswordField,
    Rule,
    TextField,
} from "@/components/MemberZone/Fields";
import {
    submitButtonClasses,
    linkClasses,
} from "@/components/MemberZone/styles";

const forgotLink = (className: string) => (
    <Link href="/forgot-password" className={linkClasses(className)}>
        Wachtwoord vergeten?
    </Link>
);

export default function LoginForm() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [credentialsError, setCredentialsError] = useState<string | null>(
        null,
    );
    const [formError, setFormError] = useState<string | null>(null);
    // Checked by default. Below 768px the box is hidden (as in the app) and members stay signed in.
    const [remember, setRemember] = useState(true);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setCredentialsError(null);
        setFormError(null);
        setLoading(true);

        let result: Awaited<ReturnType<typeof loginMember>>;
        try {
            result = await loginMember({ email, password, remember });
        } catch {
            result = { ok: false, error: "generic" };
        }

        if (result.ok) {
            router.push("/dashboard");
            router.refresh();
            return;
        }

        setLoading(false);

        // Keep what was typed; say what's wrong in one Dutch line.
        if (result.error === "credentials") {
            setCredentialsError(
                "Dit e-mailadres en wachtwoord horen niet bij elkaar.",
            );
        } else if (result.error === "rateLimited") {
            setFormError(
                "Te veel pogingen. Probeer het over een kwartier opnieuw.",
            );
        } else {
            setFormError(GENERIC_ERROR);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            noValidate={false}
            className="flex flex-col gap-space-28 max-md:gap-space-22"
        >
            <div className="flex flex-col gap-5 max-md:gap-space-16">
                <TextField
                    label="E-mailadres"
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder="naam@voorbeeld.nl"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <PasswordField
                    label="Wachtwoord"
                    name="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    labelAside={forgotLink("text-sm leading-5 max-md:hidden")}
                    error={credentialsError}
                />
                <Checkbox
                    label="Ingelogd blijven"
                    name="remember"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="max-md:hidden"
                />
            </div>

            {formError && <FormError>{formError}</FormError>}

            <button
                type="submit"
                disabled={loading}
                className={submitButtonClasses()}
            >
                {loading ? "Bezig met inloggen…" : "Inloggen"}
            </button>

            {forgotLink(
                "hidden self-center px-2 py-2.75 text-[15px] leading-5.5 max-md:inline",
            )}

            <div className="max-md:hidden">
                <Rule />
            </div>

            <div className="flex flex-col gap-space-8">
                <p className="m-0 type-web-small text-text-body">
                    Nog geen lid?{" "}
                    <span className="max-md:hidden">
                        Je account wordt aangemaakt zodra je lid wordt.{" "}
                    </span>
                    <a href={PROEFLES_URL} className={linkClasses()}>
                        Plan je gratis proefles →
                    </a>
                </p>
                <p className="m-0 type-web-small text-text-body">
                    Wel lid, maar nog nooit ingelogd?{" "}
                    <Link href="/register" className={linkClasses()}>
                        Activeer je account
                    </Link>
                </p>
            </div>
        </form>
    );
}

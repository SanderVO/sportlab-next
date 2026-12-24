"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { GENERIC_ERROR, postAuth } from "@/components/MemberZone/authApi";
import { FormError, PasswordField } from "@/components/MemberZone/Fields";
import {
    submitButtonClasses,
    linkClasses,
} from "@/components/MemberZone/styles";
import { MIN_PASSWORD_LENGTH } from "@/utilities/passwordPolicy";

export default function ResetPasswordForm({ token }: { token: string }) {
    const router = useRouter();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [confirmError, setConfirmError] = useState<string | null>(null);
    const [formError, setFormError] = useState<React.ReactNode>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordError(null);
        setConfirmError(null);
        setFormError(null);

        if (password.length < MIN_PASSWORD_LENGTH) {
            setPasswordError(
                `Kies een wachtwoord van minimaal ${MIN_PASSWORD_LENGTH} tekens.`,
            );
            return;
        }

        if (password !== confirmPassword) {
            setConfirmError("De wachtwoorden zijn niet hetzelfde.");
            return;
        }

        setLoading(true);
        const result = await postAuth("reset-password", { password, token });

        if (result.ok) {
            // Payload sets the login cookie on a successful reset.
            router.push("/dashboard");
            router.refresh();
            return;
        }

        setLoading(false);

        if (result.status === 400 || result.status === 403) {
            setFormError(
                <>
                    Deze link is verlopen of al gebruikt.{" "}
                    <Link href="/forgot-password" className={linkClasses()}>
                        Vraag een nieuwe aan
                    </Link>
                </>,
            );
        } else {
            setFormError(GENERIC_ERROR);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-space-28 max-md:gap-space-22"
        >
            <div className="flex flex-col gap-5 max-md:gap-4">
                <PasswordField
                    label="Nieuw wachtwoord"
                    name="password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={passwordError}
                />
                <PasswordField
                    label="Herhaal wachtwoord"
                    name="confirmPassword"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    error={confirmError}
                />
            </div>

            {formError && <FormError>{formError}</FormError>}

            <button
                type="submit"
                disabled={loading}
                className={submitButtonClasses()}
            >
                {loading ? "Bezig…" : "Wachtwoord opslaan"}
            </button>
        </form>
    );
}

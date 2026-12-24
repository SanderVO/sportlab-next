"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { carryOverLanguageAfterReset } from "@/actions/LanguageActions";
import { postAuth } from "@/components/MemberZone/authApi";
import { FormError, PasswordField } from "@/components/MemberZone/Fields";
import {
    submitButtonClasses,
    linkClasses,
} from "@/components/MemberZone/styles";
import { MIN_PASSWORD_LENGTH } from "@/utilities/passwordPolicy";

export default function ResetPasswordForm({ token }: { token: string }) {
    const t = useTranslations("resetPassword");
    const tCommon = useTranslations("common");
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
                t("tooShort", { min: String(MIN_PASSWORD_LENGTH) }),
            );
            return;
        }

        if (password !== confirmPassword) {
            setConfirmError(t("notTheSame"));
            return;
        }

        setLoading(true);
        const result = await postAuth("reset-password", { password, token });

        if (result.ok) {
            // Payload sets the login cookie on a successful reset. The language is only a nicety:
            // go on without it if this fails.
            await carryOverLanguageAfterReset().catch(() => {});
            router.push("/dashboard");
            router.refresh();
            return;
        }

        setLoading(false);

        if (result.status === 400 || result.status === 403) {
            setFormError(
                t.rich("expired", {
                    link: (chunks) => (
                        <Link href="/forgot-password" className={linkClasses()}>
                            {chunks}
                        </Link>
                    ),
                }),
            );
        } else {
            setFormError(tCommon("genericError"));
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
                    label={t("newPassword")}
                    name="password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={passwordError}
                />
                <PasswordField
                    label={t("repeatPassword")}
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
                {loading ? tCommon("busy") : t("submit")}
            </button>
        </form>
    );
}

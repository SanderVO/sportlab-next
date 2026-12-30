"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { isValidEmail, postAuth } from "./authApi";
import { FormError, Notice, TextField } from "./Fields";
import { submitButtonClasses, linkClasses } from "./styles";

/**
 * Asks Payload to mail a link to set a (new) password. Used by "Wachtwoord vergeten?" and by
 * "Account activeren" (members an admin created, who never chose a password).
 * The answer never says whether the address exists.
 */
export function EmailLinkForm({
    submitLabel,
    sentMessage,
}: {
    submitLabel: string;
    sentMessage: string;
}) {
    const t = useTranslations("auth");
    const tCommon = useTranslations("common");
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const sentRef = useRef<HTMLDivElement>(null);

    // The form (and its focused button) disappears: put keyboard focus on the confirmation.
    useEffect(() => {
        if (sent) sentRef.current?.focus();
    }, [sent]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setEmailError(null);
        setFormError(null);

        if (!isValidEmail(email)) {
            setEmailError(t("invalidEmail"));
            return;
        }

        setLoading(true);
        const result = await postAuth("forgot-password", {
            email: email.trim(),
        });
        setLoading(false);

        if (result.ok) {
            setSent(true);
        } else if (result.status === 429) {
            setFormError(t("tooManyRequests"));
        } else {
            setFormError(tCommon("genericError"));
        }
    };

    if (sent) {
        return (
            <div
                ref={sentRef}
                tabIndex={-1}
                className="flex flex-col gap-space-28 outline-none max-md:gap-space-22"
            >
                <Notice>{sentMessage}</Notice>
                <Link
                    href="/login"
                    className={linkClasses(
                        "-my-2.5 inline-flex min-h-11 items-center self-start",
                    )}
                >
                    {tCommon("backToLogin")}
                </Link>
            </div>
        );
    }

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-space-28 max-md:gap-space-22"
        >
            <TextField
                label={tCommon("email")}
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder={tCommon("emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
            />

            {formError && <FormError>{formError}</FormError>}

            <button
                type="submit"
                disabled={loading}
                className={submitButtonClasses()}
            >
                {loading ? tCommon("busy") : submitLabel}
            </button>

            <Link
                href="/login"
                className={linkClasses(
                    "-my-2.5 inline-flex min-h-11 items-center self-center",
                )}
            >
                {tCommon("backToLogin")}
            </Link>
        </form>
    );
}

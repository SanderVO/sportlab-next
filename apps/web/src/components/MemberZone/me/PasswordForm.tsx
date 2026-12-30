"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import React, { useEffect, useRef, useState } from "react";

import { changePassword, type PasswordResult } from "@/actions/PasswordActions";
import { ME_PATH } from "@/memberZone/paths";
import { MIN_PASSWORD_LENGTH } from "@/utilities/passwordPolicy";
import { FormError, Notice, PasswordField } from "../Fields";
import { buttonClasses } from "../styles";

type PasswordError = Pick<
    Extract<PasswordResult, { ok: false }>,
    "field" | "error"
>;

/** Phones: equal buttons over the full width (`.app-m .app-actions`). */
const actionClasses = "max-md:h-12 max-md:flex-1";

/** AccountSettings: the current and the new password. Errors stand under their field. */
export function PasswordForm() {
    const t = useTranslations("me");
    const common = useTranslations("common");
    const reset = useTranslations("resetPassword");
    const server = useTranslations("server");
    const [currentPassword, setCurrentPassword] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<PasswordError[]>([]);
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const doneRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (done) doneRef.current?.focus();
    }, [done]);

    useEffect(() => {
        if (errors.length > 0) {
            formRef.current
                ?.querySelector<HTMLInputElement>("[aria-invalid]")
                ?.focus();
        }
    }, [errors]);

    const errorOf = (field: PasswordError["field"]) =>
        errors.find((error) => error.field === field)?.error ?? null;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        const found: PasswordError[] = [];

        if (!currentPassword) {
            found.push({
                field: "currentPassword",
                error: server("currentPasswordRequired"),
            });
        }

        if (password.length < MIN_PASSWORD_LENGTH) {
            found.push({
                field: "password",
                error: reset("tooShort", { min: String(MIN_PASSWORD_LENGTH) }),
            });
        }

        setErrors(found);
        if (found.length > 0) return;

        setSaving(true);

        const result = await changePassword({
            currentPassword,
            password,
        }).catch((): PasswordResult => ({
            ok: false,
            field: null,
            error: common("genericError"),
        }));

        setSaving(false);

        if (result.ok) setDone(true);
        else setErrors([result]);
    };

    if (done) {
        return (
            <div
                ref={doneRef}
                tabIndex={-1}
                className="flex flex-col items-start gap-space-16 outline-none"
            >
                <Notice>{t("passwordChanged")}</Notice>
                <Link href={ME_PATH} className={buttonClasses("ghost-light")}>
                    {t("backToMe")}
                </Link>
            </div>
        );
    }

    const formError = errorOf(null);

    return (
        <form
            ref={formRef}
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-5 max-md:gap-4"
        >
            <PasswordField
                label={t("currentPassword")}
                name="currentPassword"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                error={errorOf("currentPassword")}
            />
            <PasswordField
                label={t("newPassword")}
                name="password"
                autoComplete="new-password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={errorOf("password")}
            />
            {formError && <FormError>{formError}</FormError>}
            <div className="flex flex-wrap gap-3">
                <Link
                    href={ME_PATH}
                    className={buttonClasses("ghost-light", actionClasses)}
                >
                    {t("cancel")}
                </Link>
                <button
                    type="submit"
                    disabled={saving}
                    className={buttonClasses("ink", actionClasses)}
                >
                    {saving ? common("busy") : t("save")}
                </button>
            </div>
        </form>
    );
}

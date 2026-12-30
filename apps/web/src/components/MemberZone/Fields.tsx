"use client";

import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import React, { useId, useState } from "react";

import { cn } from "@/utilities/ui";
import { focusRing } from "./styles";

const inputClasses = cn(
    "box-border h-13 w-full rounded-card border border-control-border bg-surface-field px-space-16 type-app-input text-text-strong placeholder:text-text-muted",
    focusRing,
);

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> & {
    label: string;
    /** Shown next to the label, e.g. the "Wachtwoord vergeten?" link on the web. */
    labelAside?: React.ReactNode;
    /** A short line under the field. Never only a red border. */
    error?: string | null;
    hint?: string;
};

function FieldShell({
    id,
    label,
    labelAside,
    error,
    hint,
    children,
}: {
    id: string;
    label: string;
    labelAside?: React.ReactNode;
    error?: string | null;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-space-8">
            <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="type-button text-text-strong">
                    {label}
                </label>
                {labelAside}
            </div>
            {children}
            {hint && !error && (
                <p id={`${id}-hint`} className="m-0 type-body text-text-muted">
                    {hint}
                </p>
            )}
            {error && (
                <p
                    id={`${id}-error`}
                    role="alert"
                    className="m-0 type-body text-text-strong"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

const describedBy = (
    id: string,
    error?: string | null,
    hint?: string,
    unit?: string,
) =>
    [
        unit ? `${id}-unit` : null,
        error ? `${id}-error` : hint ? `${id}-hint` : null,
    ]
        .filter(Boolean)
        .join(" ") || undefined;

/** `.app-field` + `.app-input`: label above, 52px input, 16px text so iOS doesn't zoom. */
export function TextField({
    label,
    labelAside,
    error,
    hint,
    unit,
    className,
    ...props
}: InputProps & {
    /** Inside the field, on the right (`.app-unit`), e.g. "kg". */
    unit?: string;
}) {
    const id = useId();

    return (
        <FieldShell
            id={id}
            label={label}
            labelAside={labelAside}
            error={error}
            hint={hint}
        >
            <div className="relative">
                <input
                    id={id}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy(id, error, hint, unit)}
                    className={cn(inputClasses, unit && "pr-12", className)}
                    {...props}
                />
                {unit && (
                    <span
                        id={`${id}-unit`}
                        className="pointer-events-none absolute top-3.5 right-4 type-app-input text-text-muted"
                    >
                        {unit}
                    </span>
                )}
            </div>
        </FieldShell>
    );
}

/** `.app-pw`: password input with a 44px `eye` toggle. */
export function PasswordField({
    label,
    labelAside,
    error,
    hint,
    className,
    ...props
}: Omit<InputProps, "type">) {
    const id = useId();
    const t = useTranslations("common");
    const [visible, setVisible] = useState(false);

    return (
        <FieldShell
            id={id}
            label={label}
            labelAside={labelAside}
            error={error}
            hint={hint}
        >
            <div className="relative">
                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy(id, error, hint)}
                    className={cn(inputClasses, "pr-14", className)}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? t("hidePassword") : t("showPassword")}
                    aria-pressed={visible}
                    className={cn(
                        "absolute top-1 right-1 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-text-body",
                        focusRing,
                    )}
                >
                    {visible ? (
                        <EyeOff size={18} strokeWidth={1.75} aria-hidden />
                    ) : (
                        <Eye size={18} strokeWidth={1.75} aria-hidden />
                    )}
                </button>
            </div>
        </FieldShell>
    );
}

/** `.app-check`: 20px checkbox with the label on the right. */
export function Checkbox({
    label,
    className,
    ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
    label: string;
}) {
    return (
        <label
            className={cn(
                "flex cursor-pointer items-center gap-3 type-web-small text-text-body",
                className,
            )}
        >
            <input
                type="checkbox"
                className={cn("m-0 size-5 accent-surface-inverse", focusRing)}
                {...props}
            />
            {label}
        </label>
    );
}

/** A form-level message (not tied to one field), e.g. a network error. */
export function FormError({ children }: { children: React.ReactNode }) {
    return (
        <p role="alert" className="m-0 type-body text-text-strong">
            {children}
        </p>
    );
}

/** Quiet confirmation in `sand` (never orange or red). Sand in both themes, so its text stays ink. */
export function Notice({ children }: { children: React.ReactNode }) {
    return (
        <div
            role="status"
            data-theme="light"
            className="rounded-card bg-sand p-5 type-web-small text-text-strong"
        >
            {children}
        </div>
    );
}

/** `.app-rule`. */
export function Rule() {
    return <div className="h-px bg-line" />;
}

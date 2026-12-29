import { cn } from "@/utilities/ui";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "cta" | "ink" | "ghost";

const base =
    "type-button inline-flex min-h-11 items-center justify-center rounded-pill px-space-22 text-center transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed";

const variants: Record<Variant, string> = {
    cta: "bg-cta text-on-cta hover:enabled:opacity-90 disabled:bg-line disabled:text-text-body",
    ink: "bg-surface-inverse text-on-inverse hover:enabled:opacity-90",
    ghost: "border border-text-strong bg-transparent text-text-strong hover:enabled:bg-surface-field disabled:border-line disabled:text-text-muted",
};

export const eventButtonClass = (
    variant: Variant = "ink",
    className?: string,
) => cn(base, variants[variant], className);

type ButtonProps = {
    variant?: Variant;
    className?: string;
    children: ReactNode;
} & Omit<ComponentProps<"button">, "className">;

export function EventButton({
    variant = "ink",
    className,
    type = "button",
    children,
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            className={eventButtonClass(variant, className)}
            {...props}
        >
            {children}
        </button>
    );
}

type ButtonLinkProps = {
    variant?: Variant;
    className?: string;
    children: ReactNode;
} & Omit<ComponentProps<typeof Link>, "className">;

export function EventButtonLink({
    variant = "ink",
    className,
    children,
    ...props
}: ButtonLinkProps) {
    return (
        <Link className={eventButtonClass(variant, className)} {...props}>
            {children}
        </Link>
    );
}

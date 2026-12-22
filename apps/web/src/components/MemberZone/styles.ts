import { cn } from "@/utilities/ui";

/** Focus outline for every interactive element in the member zone (2px `focus-ring`, 2px offset). */
export const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export type ButtonVariant = "cta" | "ink" | "ghost-light" | "sand";

const buttonVariants: Record<ButtonVariant, string> = {
    // THE action: one per screen. Ink label on orange, never white.
    cta: "bg-cta text-on-cta",
    // Ink with a white label; in the dark theme sand with an ink label.
    ink: "bg-surface-inverse text-on-inverse",
    "ghost-light": "border-text-strong bg-transparent text-text-strong",
    // Secondary on the dark panel only.
    sand: "bg-sand text-ink",
};

/** Design-system Button (`.sl-btn`): 45px pill, Poppins 600 14px. */
export const buttonClasses = (
    variant: ButtonVariant = "cta",
    className?: string,
) =>
    cn(
        "inline-flex h-11.25 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-pill border border-transparent px-space-22 type-button no-underline",
        "disabled:cursor-not-allowed disabled:opacity-60",
        focusRing,
        buttonVariants[variant],
        className,
    );

/** Full-width form submit (`.app-submit`): 52px tall, 15px label. No 15px button style in tokens.json yet. */
export const submitButtonClasses = (variant: ButtonVariant = "cta") =>
    buttonClasses(variant, "h-13 w-full text-[15px]");

/** Text link (`.web-link`): `text-strong`, 2px underline. */
export const linkClasses = (className?: string) =>
    cn(
        "font-semibold text-text-strong underline decoration-2 underline-offset-4",
        focusRing,
        className,
    );

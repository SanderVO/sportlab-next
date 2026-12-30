import { cn } from "@/utilities/ui";

/** Focus outline for every interactive element in the member zone (2px `focus-ring`, 2px offset). */
export const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export type ButtonVariant =
    | "cta"
    | "ink"
    | "ghost-light"
    | "ghost-dark"
    | "sand"
    | "off";

const buttonVariants: Record<ButtonVariant, string> = {
    // THE action: one per screen. Ink label on orange, never white.
    cta: "bg-cta text-on-cta",
    // Ink with a white label; in the dark theme sand with an ink label.
    ink: "bg-surface-inverse text-on-inverse",
    "ghost-light": "border-text-strong bg-transparent text-text-strong",
    // Outline on the fixed dark panel (.app-panel.sl-dark), never on a themed ground.
    "ghost-dark": "border-white bg-transparent text-white",
    // Secondary on the dark panel only.
    sand: "bg-sand text-ink",
    // The disabled "Geen credits" look (`.app-btn-off`): dashed, muted, full opacity, no hover.
    off: "cursor-not-allowed border-control-border border-dashed bg-transparent text-text-muted disabled:opacity-100",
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

/** Design-system icon button (`.app-iconbtn`): 44px round outline, e.g. the week arrows. */
export const iconButtonClasses = (className?: string) =>
    cn(
        "inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-pill border border-text-strong bg-transparent p-0 text-text-strong",
        focusRing,
        className,
    );

/** Makes the tap area of a text link of one line 44px high, without taking up more room. */
export const tapArea =
    "relative after:absolute after:inset-x-0 after:-inset-y-3 after:content-['']";

/** Text link (`.web-link`): `text-strong`, 2px underline. */
export const linkClasses = (className?: string) =>
    cn(
        "font-semibold text-text-strong underline decoration-2 underline-offset-4",
        focusRing,
        className,
    );

/** A text link on its own, such as "Alle lessen →" next to a card title. */
export const standaloneLinkClasses = (className?: string) =>
    linkClasses(cn("type-button", tapArea, className));

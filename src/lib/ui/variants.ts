/**
 * Buttons and links from the design system's Button component: pills, 45px
 * tall, Poppins 600 14px. `cta` (orange) is the one action per piece; every
 * other button is ink, sand or an outline.
 *
 * The legacy names (`orange`, `black`, `beige`, …) are stored in Payload
 * content, so they stay valid and map onto the design-system variants. The
 * secondary and ghost variants follow the ground they sit on (see the
 * `tone-*` utilities in sportlab-theme.css): sand on dark, ink on light.
 */
const cta = "bg-cta text-on-cta hover:opacity-90";
const ink = "bg-ink text-white hover:opacity-90";
const sand = "bg-sand text-ink hover:opacity-90";
const secondary =
    "bg-tone-secondary text-tone-on-secondary hover:opacity-90";
const ghost =
    "border-tone-strong bg-transparent text-tone-strong hover:bg-tone-strong/10";
const ghostDark = "border-white bg-transparent text-white hover:bg-white/10";
const ghostLight = "border-ink bg-transparent text-ink hover:bg-ink/10";
const link =
    "type-hp-link text-tone-strong underline decoration-2 underline-offset-4 hover:decoration-[3px]";

export const uiVariants = {
    base: [
        "inline-flex shrink-0 items-center justify-center gap-1.5",
        "rounded-pill border border-transparent type-button no-underline",
        "cursor-pointer select-none whitespace-nowrap transition-[background-color,opacity] duration-200",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        "disabled:pointer-events-none disabled:opacity-50",
    ].join(" "),

    variants: {
        cta,
        ink,
        sand,
        secondary,
        ghost,
        ghostDark,
        ghostLight,
        link,

        // Stored in Payload content (link fields in rich text).
        orange: cta,
        orangeBorder: ghost,
        beige: secondary,
        beigeBorder: ghost,
        black: secondary,
        blackBorder: ghost,
        inline: link,
        service: link,

        // Header and footer navigation.
        nav: "type-hp-nav text-tone-strong no-underline",
        footer: "text-tone-muted no-underline hover:text-white hover:underline underline-offset-3",
    },

    sizes: {
        sm: "h-10 px-4",
        md: "h-[45px] px-space-22",
        lg: "h-[52px] px-6",
    },
} as const;

/** Variants that render as text, without the pill base and size. */
export const textVariants: readonly string[] = [
    "inline",
    "link",
    "service",
    "nav",
    "footer",
];

export type Variant = keyof typeof uiVariants.variants;
export type Size = keyof typeof uiVariants.sizes;

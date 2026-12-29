/**
 * The design system's colours and fonts for emails. Mail clients can't read our CSS, so these are
 * copies: update them when a colour in `packages/design-tokens/tokens.json` changes.
 */
export const colors = {
    ink: "#14110D",
    white: "#FFFFFF",
    sand: "#E8E0CE",
    warmWhite: "#F6F2EA",
    surfacePage: "#DCD9D1",
    textBody: "#3B362F",
    textMuted: "#625D54",
    textOnPanelEyebrow: "#A59B8E",
    line: "#C8C2B6",
    cta: "#E8842B",
    onCta: "#14110D",
} as const;

export const fonts = {
    sans: "Poppins, 'Helvetica Neue', Helvetica, Arial, sans-serif",
    label: "Archivo, 'Helvetica Neue', Helvetica, Arial, sans-serif",
    wordmark: "'Bebas Neue', 'Arial Narrow', Arial, sans-serif",
} as const;

export const radiusCard = "8px";

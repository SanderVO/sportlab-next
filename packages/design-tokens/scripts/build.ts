/**
 * Generates dist/theme.css (Tailwind v4) and dist/native.ts (React Native) from tokens.json.
 * Run with `pnpm --filter @sportlab/design-tokens build`. Node runs this file directly
 * (type stripping, Node 24+), so it has no dependencies.
 *
 * Themed colours have a light and a dark value. theme.css follows the device's setting, and
 * data-theme="light" or "dark" on an element fixes the theme for it and everything inside.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

type Themed = string | { light: string; dark: string };

interface TypeStyle {
    name: string;
    family?: string;
    fontSize: string;
    lineHeight: string;
    fontWeight: number;
    letterSpacing?: string;
    usage?: string;
}

interface Tokens {
    color: { tokens: Array<{ name: string; value: Themed }> };
    type: {
        families: Record<string, string>;
        groups: Array<{ name: string; family: string; styles: TypeStyle[] }>;
    };
    spacing: { tokens: Array<{ name: string; value: string }> };
    radius: { tokens: Array<{ name: string; value: string }> };
}

interface PhoneSize {
    fontSize: string;
    lineHeight?: string;
}

const root = new URL("../", import.meta.url);
const readJson = (file: string) =>
    JSON.parse(readFileSync(new URL(file, root), "utf8"));

const tokens: Tokens = readJson("tokens.json");
const version: string = readJson("design-system.json").lastChange.at;

/** next/font variable per family; the app doesn't set these and gets the plain family name. */
const WEB_FONT_VARIABLES: Record<string, string> = {
    display: "--font-anton",
    sans: "--font-poppins",
    label: "--font-archivo",
    wordmark: "--font-bebas",
};

/** React Native needs one family per weight. These are the fonts' PostScript names. */
const NATIVE_FONTS: Record<string, Record<number, string>> = {
    display: { 400: "Anton-Regular" },
    sans: {
        400: "Poppins-Regular",
        500: "Poppins-Medium",
        600: "Poppins-SemiBold",
        700: "Poppins-Bold",
    },
    label: {
        600: "Archivo-SemiBold",
        700: "Archivo-Bold",
        800: "Archivo-ExtraBold",
    },
    wordmark: { 400: "BebasNeue-Regular" },
};

/** Anton and the Bebas Neue wordmark are always uppercase. */
const UPPERCASE_FAMILIES = ["display", "wordmark"];

/**
 * Bebas Neue has about 0.1em more space below its capitals than above, so the wordmark needs this top
 * padding to look vertically centred.
 */
const WORDMARK_PADDING_TOP_EM = 0.12;

/** The design system's phone layout applies below 768px. */
const PHONE_QUERY = "@media (max-width: 767px)";

function fail(message: string): never {
    throw new Error(`design-tokens: ${message}`);
}

function match(value: string, pattern: RegExp, what: string): string {
    return (
        pattern.exec(value)?.[1] ?? fail(`unexpected ${what} value "${value}"`)
    );
}

const px = (value: string, what: string) =>
    Number(match(value, /^(\d+(?:\.\d+)?)px$/, what));

const round = (value: number) => Math.round(value * 100) / 100;

function uniqueNames(items: Array<{ name: string }>, what: string) {
    const seen = new Set<string>();
    for (const { name } of items) {
        match(name, /^([a-z][a-z0-9-]*)$/, `${what} name`);
        if (seen.has(name)) fail(`duplicate ${what} "${name}"`);
        seen.add(name);
    }
}

/**
 * tokens.json has no field for phone sizes: they are written in a style's usage note, as
 * "Phone 28px/34px." or "Mobile 56px.". Fails on a mention it can't parse, so that a
 * reworded note never silently drops the phone size.
 */
function phoneSize({ name, usage = "" }: TypeStyle): PhoneSize | undefined {
    const found = [
        ...usage.matchAll(
            /\b(?:Phone|Mobile) (\d+(?:\.\d+)?px)(?:\/(\d+(?:\.\d+)?px))?/g,
        ),
    ];
    const mentions = usage.match(/\b(?:phone|mobile)\b/gi)?.length ?? 0;
    if (mentions !== found.length || found.length > 1) {
        fail(`can't read the phone size of "${name}" from its usage: ${usage}`);
    }
    return found[0] && { fontSize: found[0][1], lineHeight: found[0][2] };
}

const hex = (value: string, name: string) =>
    match(
        value,
        /^(#(?:[0-9a-f]{6}|[0-9a-f]{8}))$/i,
        `colour "${name}"`,
    ).toLowerCase();

const colors = tokens.color.tokens.map(({ name, value }) => {
    const { light, dark } =
        typeof value === "string" ? { light: value, dark: value } : value;
    return {
        name,
        light: hex(light, name),
        dark: hex(dark, name),
        themed: typeof value !== "string",
    };
});
const spacing = tokens.spacing.tokens;
const radii = tokens.radius.tokens.map(({ name, value }) => ({
    name: match(name, /^radius-(.+)$/, "radius name"),
    value,
}));
const styles = tokens.type.groups.flatMap((group) =>
    group.styles.map((style) => ({
        ...style,
        family: style.family ?? group.family,
        phone: phoneSize(style),
    })),
);

uniqueNames(colors, "colour");
uniqueNames(spacing, "spacing");
uniqueNames(radii, "radius");
uniqueNames(styles, "type style");
for (const { name, value } of [...spacing, ...radii]) px(value, name);

const banner = `Generated by packages/design-tokens/scripts/build.ts. Do not edit.
   One More Reason design system, lastChange.at ${version}.`;

function buildThemeCss(): string {
    const fonts = Object.entries(tokens.type.families).map(([key, stack]) => {
        const variable =
            WEB_FONT_VARIABLES[key] ?? fail(`unknown font family "${key}"`);
        const [first, ...fallbacks] = stack.split(", ");
        return `    --font-${key}: ${[`var(${variable}, ${first})`, ...fallbacks].join(", ")};`;
    });

    const utilities = styles.map((style) => {
        const lines = [
            `font-family: var(--font-${style.family});`,
            `font-size: ${style.fontSize};`,
            `line-height: ${style.lineHeight};`,
            `font-weight: ${style.fontWeight};`,
        ];
        if (style.letterSpacing) {
            lines.push(`letter-spacing: ${style.letterSpacing};`);
        }
        if (UPPERCASE_FAMILIES.includes(style.family))
            lines.push("text-transform: uppercase;");
        if (style.family === "wordmark")
            lines.push(`padding-top: ${WORDMARK_PADDING_TOP_EM}em;`);
        if (style.phone) {
            lines.push(
                `${PHONE_QUERY} {`,
                `    font-size: ${style.phone.fontSize};`,
            );
            if (style.phone.lineHeight) {
                lines.push(`    line-height: ${style.phone.lineHeight};`);
            }
            lines.push("}");
        }
        return `@utility type-${style.name} {\n${lines.map((line) => `    ${line}`).join("\n")}\n}`;
    });

    const themed = (theme: "light" | "dark", indent = "    ") =>
        [
            `color-scheme: ${theme};`,
            ...colors
                .filter((color) => color.themed)
                .map((color) => `--${color.name}: ${color[theme]};`),
        ]
            .map((line) => indent + line)
            .join("\n");
    const fixed = [
        ...colors
            .filter((color) => !color.themed)
            .map(({ name, light }) => ({ name, value: light })),
        ...spacing,
    ];

    return `/* ${banner}
   Import after Tailwind: @import "tailwindcss"; @import "@sportlab/design-tokens/theme.css"; */

:root {
${fixed.map(({ name, value }) => `    --${name}: ${value};`).join("\n")}
}

:root,
[data-theme="light"] {
${themed("light")}
}

/* Keep both dark blocks: the device's setting, and an explicit data-theme="dark". */
@media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
${themed("dark", "        ")}
    }
}

[data-theme="dark"] {
${themed("dark")}
}

@theme inline {
${colors.map(({ name }) => `    --color-${name}: var(--${name});`).join("\n")}
}

@theme static {
${fonts.join("\n")}
${spacing.map(({ name, value }) => `    --spacing-${name}: ${value};`).join("\n")}
${radii.map(({ name, value }) => `    --radius-${name}: ${value};`).join("\n")}
}

${utilities.join("\n\n")}
`;
}

function buildNativeTs(): string {
    const typeStyles = styles.map((style) => {
        const fontSize = px(
            style.phone?.fontSize ?? style.fontSize,
            `${style.name} font size`,
        );
        const lineHeight = style.phone?.lineHeight ?? style.lineHeight;
        const native: Record<string, string | number> = {
            fontFamily:
                NATIVE_FONTS[style.family]?.[style.fontWeight] ??
                fail(`no ${style.family} font for weight ${style.fontWeight}`),
            fontSize,
            // Unitless line heights are a multiple of the font size; React Native needs px.
            lineHeight: /^\d*\.?\d+$/.test(lineHeight)
                ? round(Number(lineHeight) * fontSize)
                : px(lineHeight, `${style.name} line height`),
        };
        if (style.letterSpacing) {
            const em = match(
                style.letterSpacing,
                /^(-?\d*\.?\d+)em$/,
                `${style.name} letter spacing`,
            );
            native.letterSpacing = round(Number(em) * fontSize);
        }
        if (UPPERCASE_FAMILIES.includes(style.family))
            native.textTransform = "uppercase";
        if (style.family === "wordmark")
            native.paddingTop = round(WORDMARK_PADDING_TOP_EM * fontSize);
        return [style.name, native] as const;
    });

    const constant = (
        name: string,
        entries: Array<readonly [string, unknown]>,
    ) =>
        `export const ${name} = ${JSON.stringify(Object.fromEntries(entries), null, 4)} as const;\n`;
    const toPx = ({ name, value }: { name: string; value: string }) =>
        [name, px(value, name)] as const;

    return `/* ${banner}
   Type styles use the design system's phone sizes where it has them. They assign to React
   Native's TextStyle; the weight is in the font family, so don't add fontWeight. */

${constant("colors", [
    [
        "light",
        Object.fromEntries(colors.map(({ name, light }) => [name, light])),
    ],
    ["dark", Object.fromEntries(colors.map(({ name, dark }) => [name, dark]))],
])}
${constant("spacing", spacing.map(toPx))}
${constant("radius", radii.map(toPx))}
${constant("type", typeStyles)}
export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof typeof colors.light;
export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radius;
export type TypeToken = keyof typeof type;
`;
}

// Build both before writing, so a bad token leaves the previous output in place.
const outputs = {
    "theme.css": buildThemeCss(),
    "native.ts": buildNativeTs(),
};
mkdirSync(new URL("dist/", root), { recursive: true });
for (const [file, content] of Object.entries(outputs)) {
    writeFileSync(new URL(`dist/${file}`, root), content);
}
console.log(
    `design-tokens ${version}: ${colors.length} colours, ${spacing.length} spacing, ${radii.length} radii, ${styles.length} type styles`,
);

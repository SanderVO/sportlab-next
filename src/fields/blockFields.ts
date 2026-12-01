import type { ArrayField, Field, SelectField } from "payload";
import { link } from "./link";

/**
 * Shared fields for the page blocks, following the "Sportlab page blocks"
 * design: every block sits on one of four grounds, a titled block has an
 * eyebrow and a title style, and Content and Cycle timeline can be a panel.
 */

export type BlockBackground =
    | "backgroundPage"
    | "backgroundLight"
    | "backgroundWhite"
    | "backgroundDark";

/** The ground of a block: Grijs (surface-page, the default), Beige (sand), Wit (warm-white) or Zwart (the dark glow). */
export const backgroundColorField = (
    defaultValue: BlockBackground = "backgroundPage",
): SelectField => ({
    label: { en: "Background color", nl: "Achtergrondkleur" },
    name: "backgroundColor",
    type: "select",
    defaultValue,
    required: true,
    options: [
        { label: { en: "Gray", nl: "Grijs" }, value: "backgroundPage" },
        { label: { en: "Beige", nl: "Beige" }, value: "backgroundLight" },
        { label: { en: "White", nl: "Wit" }, value: "backgroundWhite" },
        { label: { en: "Black", nl: "Zwart" }, value: "backgroundDark" },
    ],
});

export const eyebrowField: Field = {
    label: { en: "Eyebrow", nl: "Eyebrow" },
    name: "eyebrow",
    type: "text",
    required: false,
    admin: {
        description: {
            en: 'Optional: a short label above the title, in spaced caps (e.g. "Over Sportlab · sinds 2017").',
            nl: 'Optioneel: een kort label boven de titel, in hoofdletters met extra letterafstand (bijv. "Over Sportlab · sinds 2017").',
        },
    },
};

/** Anton for a short English title, Poppins for a Dutch heading. */
export const titleStyleField: SelectField = {
    label: { en: "Title style", nl: "Titelstijl" },
    name: "titleStyle",
    type: "select",
    defaultValue: "display",
    required: true,
    options: [
        {
            label: { en: "Anton (short, English)", nl: "Anton (kort, Engels)" },
            value: "display",
        },
        {
            label: { en: "Poppins (Dutch)", nl: "Poppins (Nederlands)" },
            value: "warm",
        },
    ],
};

/** Full width, or a rounded panel on the gray page ground. */
export const layoutWidthField: SelectField = {
    label: { en: "Layout", nl: "Weergave" },
    name: "layoutWidth",
    type: "select",
    defaultValue: "full",
    required: true,
    options: [
        { label: { en: "Full width", nl: "Volledig" }, value: "full" },
        { label: { en: "Panel", nl: "Paneel" }, value: "panel" },
    ],
};

/** Up to two buttons. In the hero the first is the orange action. */
export const linksField = (
    description: { en: string; nl: string },
): ArrayField => ({
    label: { en: "Links", nl: "Links" },
    name: "links",
    type: "array",
    maxRows: 2,
    labels: {
        singular: { en: "Link", nl: "Link" },
        plural: { en: "Links", nl: "Links" },
    },
    admin: { initCollapsed: true, description },
    fields: [link()],
});

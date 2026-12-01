import { backgroundColorField, titleStyleField } from "@/fields/blockFields";
import { link } from "@/fields/link";
import type { Block, Field } from "payload";

const carouselItemFields: Field[] = [
    {
        label: { en: "Avatar", nl: "Avatar" },
        name: "media",
        type: "upload",
        relationTo: "media",
        required: false,
    },
    {
        label: { en: "Text", nl: "Tekst" },
        name: "text",
        type: "textarea",
        required: true,
    },
    {
        label: { en: "Name", nl: "Naam" },
        name: "name",
        type: "text",
        required: true,
    },
    {
        label: { en: "Google Review URL", nl: "Google Review URL" },
        name: "google_url",
        type: "text",
        required: false,
    },
];

export const Carousel: Block = {
    slug: "carousel",
    interfaceName: "CarouselBlock",
    fields: [
        {
            label: { en: "Title", nl: "Titel" },
            name: "title",
            type: "text",
            required: true,
        },
        {
            label: { en: "Eyebrow", nl: "Eyebrow" },
            name: "subtitle",
            type: "text",
            required: true,
            admin: {
                description: {
                    en: 'The short label above the title (e.g. "Eerlijke verhalen").',
                    nl: 'Het korte label boven de titel (bijv. "Eerlijke verhalen").',
                },
            },
        },
        titleStyleField,
        backgroundColorField(),
        {
            label: { en: "Has a link", nl: "Heeft een link" },
            name: "enableLink",
            type: "checkbox",
        },
        link({
            admin: {
                condition: (_data, siblingData) => Boolean(siblingData?.enableLink),
                description: {
                    en: 'Shown next to the title (e.g. "Alle reviews op Google →").',
                    nl: 'Staat naast de titel (bijv. "Alle reviews op Google →").',
                },
            },
        }),
        {
            name: "carouselItems",
            type: "array",
            admin: {
                initCollapsed: true,
            },
            fields: carouselItemFields,
        },
    ],
};

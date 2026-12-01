import { eyebrowField } from "@/fields/blockFields";
import { defaultLexicalFeatures } from "@/fields/defaultLexicalFeatures";
import { link } from "@/fields/link";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import type { Block, Field } from "payload";

const fields: Field[] = [
    {
        name: "backgroundColor",
        type: "select",
        label: { en: "Background color", nl: "Achtergrondkleur" },
        options: [
            {
                label: { en: "White", nl: "Wit" },
                value: "white",
            },
            {
                label: { en: "Beige", nl: "Beige" },
                value: "beige",
            },
            {
                label: { en: "Black", nl: "Zwart" },
                value: "black",
            },
        ],
        defaultValue: "white",
        required: true,
    },
    {
        name: "image",
        type: "upload",
        label: { en: "Image", nl: "Afbeelding" },
        relationTo: "media",
        required: true,
    },
    {
        name: "content",
        type: "richText",
        label: { en: "Content", nl: "Content" },
        editor: lexicalEditor({ features: [...defaultLexicalFeatures] }),
        required: true,
    },
    {
        name: "priceType",
        type: "text",
        label: { en: "Price type", nl: "Prijstype" },
        required: true,
    },
    {
        name: "price",
        type: "number",
        label: { en: "Price", nl: "Prijs" },
        required: true,
    },
    link(),
];

export const ServiceCardBlock: Block = {
    slug: "serviceCardBlock",
    interfaceName: "ServiceCardBlock",
    labels: {
        singular: { en: "Service block", nl: "Service Blok" },
        plural: { en: "Service blocks", nl: "Service Blokken" },
    },
    fields: [
        eyebrowField,
        {
            name: "title",
            type: "text",
            label: { en: "Title", nl: "Titel" },
            required: false,
        },
        {
            name: "footerText",
            type: "text",
            label: { en: "Footer text", nl: "Footertekst" },
        },
        {
            name: "columns",
            type: "array",
            label: { en: "Columns", nl: "Kolommen" },
            required: true,
            fields: fields,
        },
    ],
};

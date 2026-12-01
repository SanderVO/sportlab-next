import { defaultLexicalFeatures } from "@/fields/defaultLexicalFeatures";
import { BlocksFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import type { Block, Field } from "payload";
import { FormBlock } from "../Form/config";

export const columnFields: Field[] = [
    {
        label: { en: "Content", nl: "Content" },
        name: "richText",
        type: "richText",
        required: true,
        editor: lexicalEditor({
            features: [
                ...defaultLexicalFeatures,
                BlocksFeature({ blocks: [FormBlock] }),
            ],
        }),
    },
];

export const ColumnsBlock: Block = {
    labels: {
        singular: { en: "Column", nl: "Kolom" },
        plural: { en: "Columns", nl: "Kolommen" },
    },
    slug: "columnsBlock",
    interfaceName: "ColumnsBlock",
    fields: [
        {
            label: { en: "Style", nl: "Stijl" },
            name: "style",
            type: "select",
            defaultValue: "rules",
            options: [
                {
                    label: { en: "Text with a dividing line", nl: "Tekst met scheidingslijn" },
                    value: "rules",
                },
                {
                    label: { en: "Tiles (a number in Anton with a line of text)", nl: "Tegels (een cijfer in Anton met een regel tekst)" },
                    value: "tiles",
                },
            ],
        },
        {
            label: { en: "Columns", nl: "Kolommen" },
            name: "columns",
            type: "array",
            minRows: 2,
            maxRows: 4,
            fields: columnFields,
        },
    ],
};

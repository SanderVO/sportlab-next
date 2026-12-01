import { defaultLexicalFeatures } from "@/fields/defaultLexicalFeatures";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import type { Block } from "payload";

export const FAQBlock: Block = {
    slug: "faqBlock",
    interfaceName: "FAQBlock",
    labels: {
        singular: { en: "Question & Answer", nl: "Vraag & Antwoord" },
        plural: { en: "Questions & Answers", nl: "Vragen & Antwoorden" },
    },
    fields: [
        {
            name: "items",
            type: "array",
            label: { en: "Questions & Answers", nl: "Vragen & Antwoorden" },
            minRows: 1,
            fields: [
                {
                    name: "question",
                    type: "text",
                    label: { en: "Question", nl: "Vraag" },
                    required: true,
                },
                {
                    name: "answer",
                    type: "richText",
                    label: { en: "Answer", nl: "Antwoord" },
                    required: true,
                    editor: lexicalEditor({
                        features: [...defaultLexicalFeatures],
                    }),
                },
            ],
        },
    ],
};

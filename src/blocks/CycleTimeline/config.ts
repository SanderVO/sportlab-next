import { backgroundColorField, eyebrowField, layoutWidthField, titleStyleField } from "@/fields/blockFields";
import { defaultLexical } from "@/fields/defaultLexical";
import type { Block, Field } from "payload";

const stageFields: Field[] = [
    {
        label: { en: "Image", nl: "Afbeelding" },
        name: "image",
        type: "upload",
        relationTo: "media",
        required: false,
    },
    {
        label: { en: "Week label", nl: "Weeklabel" },
        name: "weekLabel",
        type: "text",
        required: true,
    },
    {
        label: { en: "Phase title", nl: "Fase titel" },
        name: "phaseTitle",
        type: "text",
        required: true,
    },
    {
        label: { en: "Description", nl: "Beschrijving" },
        name: "description",
        type: "textarea",
        required: true,
    },
];

export const CycleTimeline: Block = {
    slug: "cycleTimeline",
    interfaceName: "CycleTimelineBlock",
    labels: {
        singular: { en: "Cycle timeline", nl: "Cycle timeline" },
        plural: { en: "Cycle timelines", nl: "Cycle timelines" },
    },
    fields: [
        backgroundColorField("backgroundDark"),
        layoutWidthField,
        eyebrowField,
        titleStyleField,
        {
            label: { en: "Title", nl: "Titel" },
            name: "title",
            type: "text",
            required: true,
        },
        {
            label: { en: "Subtitle", nl: "Subtitel" },
            name: "subtitle",
            type: "text",
            required: false,
        },
        {
            label: { en: "Show phase photos", nl: "Toon foto's bij de fases" },
            name: "showImages",
            type: "checkbox",
            defaultValue: false,
            admin: {
                description: {
                    en: "Off: the phases as one bar. On: a card with a photo per phase.",
                    nl: "Uit: de fases als één balk. Aan: een kaart met foto per fase.",
                },
            },
        },
        {
            label: { en: "Cycle start date", nl: "Startdatum cyclus" },
            name: "startDate",
            type: "date",
            required: false,
            admin: {
                date: {
                    pickerAppearance: "dayOnly",
                    displayFormat: "d MMMM yyyy",
                },
                description: {
                    en: "The first day of week 1. The cycle repeats after its last phase, and the current phase is highlighted. Empty: no phase is highlighted.",
                    nl: "De eerste dag van week 1. De cyclus begint opnieuw na de laatste fase en de huidige fase wordt uitgelicht. Leeg: geen fase uitgelicht.",
                },
            },
        },
        {
            label: { en: "Phases", nl: "Fases" },
            name: "stages",
            type: "array",
            minRows: 2,
            maxRows: 10,
            required: true,
            admin: {
                initCollapsed: true,
            },
            fields: stageFields,
        },
        {
            label: { en: "Footer", nl: "Voettekst" },
            name: "footerText",
            type: "text",
            required: false,
        },
        {
            label: { en: "Footer content", nl: "Voettekst content" },
            name: "footerContent",
            type: "richText",
            editor: defaultLexical,
            required: false,
        },
    ],
};

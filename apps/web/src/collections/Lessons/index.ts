import { notifyWaitlistOnLessonChange } from "./hooks/notifyWaitlistOnLessonChange";
import { authenticated } from "@/access/authenticated";
import { isAdminOrCoach } from "@/access/isAdminOrCoach";
import { isMemberBookable } from "@/utilities/bookingRules";
import { type CollectionConfig } from "payload";
import {
    applyTemplate,
    applyTemplateBeforeValidate,
} from "./hooks/applyTemplate";
import { resolveCardImage } from "./hooks/resolveCardImage";
import {
    revalidateTvLessonsOnChange,
    revalidateTvLessonsOnDelete,
} from "./hooks/revalidateTvLessons";
import { syncExerciseTrackingOnLessonUpdate } from "./hooks/syncExerciseTrackingOnLessonUpdate";

export const Lessons: CollectionConfig = {
    slug: "lessons",
    labels: {
        singular: { en: "Lesson", nl: "Les" },
        plural: { en: "Lessons", nl: "Lessen" },
    },
    access: {
        create: isAdminOrCoach,
        delete: isAdminOrCoach,
        read: authenticated,
        update: isAdminOrCoach,
    },
    admin: {
        useAsTitle: "title",
        defaultColumns: ["title", "startDate", "type", "updatedAt"],
    },
    hooks: {
        afterChange: [
            syncExerciseTrackingOnLessonUpdate,
            notifyWaitlistOnLessonChange,
            revalidateTvLessonsOnChange,
        ],
        afterDelete: [revalidateTvLessonsOnDelete],
        afterRead: [resolveCardImage],
        beforeValidate: [applyTemplateBeforeValidate],
        beforeChange: [applyTemplate],
    },
    fields: [
        {
            name: "importCsv",
            type: "ui",
            admin: {
                components: {
                    Field: "./collections/Lessons/components/ImportCsvField#ImportCsvField",
                },
            },
        },
        {
            label: { en: "Template", nl: "Sjabloon" },
            name: "template",
            type: "relationship",
            relationTo: "lesson-templates",
            hasMany: false,
            required: false,
            admin: {
                description: {
                    en: "Select a template to automatically apply its type, coaches, and default exercises.",
                    nl: "Selecteer een sjabloon om type, coaches en standaard oefeningen automatisch over te nemen.",
                },
                position: "sidebar",
            },
        },
        {
            label: { en: "Program", nl: "Programma" },
            name: "program",
            type: "relationship",
            relationTo: "programs",
            hasMany: false,
            required: false,
            index: true,
            admin: {
                description: {
                    en: "Optional: the program this lesson belongs to. Selected automatically based on the start date.",
                    nl: "Optioneel: het programma waar deze les bij hoort. Wordt automatisch gekozen op basis van de startdatum.",
                },
                position: "sidebar",
                components: {
                    Field: "./collections/Lessons/components/ProgramField#ProgramField",
                },
            },
        },
        {
            label: { en: "Title", nl: "Titel" },
            name: "title",
            type: "text",
            required: true,
            admin: {
                condition: (_, siblingData) => !siblingData?.template,
            },
        },
        {
            label: { en: "Type", nl: "Type" },
            name: "type",
            type: "select",
            required: true,
            admin: {
                condition: (_, siblingData) => !siblingData?.template,
            },
            options: [
                {
                    label: { en: "PT", nl: "PT" },
                    value: "pt",
                },
                {
                    label: { en: "Semi PT", nl: "Semi PT" },
                    value: "semi_pt",
                },
                {
                    label: { en: "Group lessons", nl: "Groepslessen" },
                    value: "group",
                },
                {
                    label: { en: "Open Gym", nl: "Open Gym" },
                    value: "open_gym",
                },
            ],
        },
        {
            label: { en: "Status", nl: "Status" },
            name: "status",
            type: "select",
            required: true,
            defaultValue: "closed",
            options: [
                {
                    label: { en: "Open", nl: "Open" },
                    value: "open",
                },
                {
                    label: { en: "Closed", nl: "Gesloten" },
                    value: "closed",
                },
                {
                    label: { en: "Cancelled", nl: "Geannuleerd" },
                    value: "cancelled",
                },
            ],
            hooks: {
                beforeValidate: [
                    ({ data, originalDoc, value }) => {
                        // A cancelled PT lesson must stay cancelled.
                        if ((value ?? originalDoc?.status) === "cancelled") {
                            return value;
                        }
                        // A coach plans personal training with the member.
                        if ((data?.type ?? originalDoc?.type) === "pt") {
                            return "closed";
                        }
                        return value;
                    },
                ],
            },
            admin: {
                condition: (_, siblingData) => {
                    return isMemberBookable(siblingData?.type);
                },
                description: {
                    en: "Members can book open lessons themselves. PT lessons are always closed: a coach enrolls the member.",
                    nl: "Leden kunnen open lessen zelf boeken. PT-lessen zijn altijd gesloten: een coach schrijft het lid in.",
                },
            },
        },
        {
            label: { en: "Cancelled at", nl: "Geannuleerd op" },
            name: "cancelledAt",
            type: "date",
            admin: {
                condition: (_, siblingData) =>
                    siblingData?.status === "cancelled",
                date: { pickerAppearance: "dayAndTime" },
            },
        },
        {
            label: { en: "Cancelled by", nl: "Geannuleerd door" },
            name: "cancelledBy",
            type: "relationship",
            relationTo: "users",
            required: false,
            admin: {
                condition: (_, siblingData) =>
                    siblingData?.status === "cancelled",
            },
        },
        {
            label: { en: "Cancellation reason", nl: "Reden annulering" },
            name: "cancelReason",
            type: "textarea",
            required: false,
            admin: {
                condition: (_, siblingData) =>
                    siblingData?.status === "cancelled",
                description: {
                    en: "Shown to participants.",
                    nl: "Zichtbaar voor deelnemers.",
                },
            },
        },
        {
            label: { en: "Start date & time", nl: "Startdatum & -tijd" },
            name: "startDate",
            type: "date",
            required: false,
            // Queried on every /tv render (range filter); needs an index to avoid a full table scan.
            index: true,
            admin: {
                condition: (_, siblingData) => !siblingData?.template,
                components: {
                    Cell: "./collections/Lessons/components/StartDateCell#StartDateCell",
                },
                date: {
                    pickerAppearance: "dayAndTime",
                },
            },
        },
        {
            label: { en: "End date & time", nl: "Einddatum & -tijd" },
            name: "endDate",
            type: "date",
            required: false,
            admin: {
                condition: (_, siblingData) => !siblingData?.template,
                date: {
                    pickerAppearance: "dayAndTime",
                },
            },
        },
        {
            label: { en: "Available spots", nl: "Aantal plekken" },
            name: "spots",
            type: "number",
            required: false,
            admin: {
                condition: (_, siblingData) => !siblingData?.template,
                description: {
                    en: "Optional: the number of available spots for this lesson.",
                    nl: "Optioneel: het aantal beschikbare plekken voor deze les.",
                },
            },
        },
        {
            label: { en: "Image", nl: "Afbeelding" },
            name: "image",
            type: "upload",
            relationTo: "media",
            required: false,
            admin: {
                description: {
                    en: "Optional: used in lesson cards. If left empty, the image from the linked template is used.",
                    nl: "Optioneel: gebruikt in lesson cards. Als leeg, wordt de afbeelding van het gekoppelde sjabloon gebruikt.",
                },
            },
        },
        {
            label: { en: "Coaches", nl: "Coaches" },
            name: "coaches",
            type: "relationship",
            relationTo: "users",
            hasMany: true,
            required: false,
            filterOptions: {
                isCoach: {
                    equals: true,
                },
            },
            admin: {
                description: {
                    en: "Link one or more coaches to this lesson.",
                    nl: "Koppel een of meerdere coaches aan deze les.",
                },
            },
        },
        {
            label: { en: "Workout blocks", nl: "Workoutblokken" },
            name: "workoutBlocks",
            type: "array",
            required: false,
            labels: {
                singular: { en: "Workout block", nl: "Workoutblok" },
                plural: { en: "Workout blocks", nl: "Workoutblokken" },
            },
            admin: {
                components: {
                    RowLabel:
                        "./collections/Lessons/components/WorkoutBlockRowLabel#WorkoutBlockRowLabel",
                },
                description: {
                    en: "Create workout blocks in the desired order and fill in each block's workout details and exercises.",
                    nl: "Maak workoutblokken aan in de gewenste volgorde en vul per blok de workoutgegevens en oefeningen in.",
                },
            },
            fields: [
                {
                    label: { en: "Workout name", nl: "Workout naam" },
                    name: "name",
                    type: "text",
                    required: true,
                },
                {
                    label: {
                        en: "Workout description",
                        nl: "Workout omschrijving",
                    },
                    name: "description",
                    type: "textarea",
                    required: false,
                },
                {
                    label: { en: "Time (minutes)", nl: "Tijd (in minuten)" },
                    name: "duration",
                    type: "number",
                    required: false,
                },
                {
                    label: { en: "Timer mode", nl: "Timermodus" },
                    name: "timerMode",
                    type: "select",
                    required: false,
                    defaultValue: "countdown",
                    options: [
                        {
                            label: { en: "Countdown", nl: "Aftellen" },
                            value: "countdown",
                        },
                        { label: { en: "EMOM", nl: "EMOM" }, value: "emom" },
                        { label: { en: "AMRAP", nl: "AMRAP" }, value: "amrap" },
                        {
                            label: { en: "Rounds", nl: "Rondes" },
                            value: "rounds",
                        },
                        {
                            label: {
                                en: "Intervals",
                                nl: "Intervallen",
                            },
                            value: "intervals",
                        },
                    ],
                    admin: {
                        description: {
                            en: "How the TV timer runs. EMOM: every exercise gets its own interval. AMRAP: count rounds within the time. Rounds: a fixed number of rounds. Intervals: a sequence of work / rest / active rest rounds, each with its own timer.",
                            nl: "Hoe de timer op de TV loopt. EMOM: elke oefening krijgt een eigen interval. AMRAP: tel rondes binnen de tijd. Rondes: een vast aantal rondes. Intervallen: een reeks werk- / rust- / actieve-rustrondes, elk met een eigen timer.",
                        },
                    },
                },
                {
                    label: {
                        en: "Highlight active exercise",
                        nl: "Actieve oefening markeren",
                    },
                    name: "highlightExercises",
                    type: "checkbox",
                    defaultValue: false,
                    admin: {
                        condition: (_, siblingData) =>
                            siblingData?.timerMode !== "countdown",
                        description: {
                            en: "On the TV, mark the exercise that is active and move to the next one when the timer runs out (EMOM, Intervals, and the rotating exercises of AMRAP / Rounds). Off: the exercises are only listed.",
                            nl: "Markeer op de TV de actieve oefening en ga naar de volgende als de timer afloopt (EMOM, Intervallen en de wisselende oefeningen van AMRAP / Rondes). Uit: de oefeningen worden alleen getoond.",
                        },
                    },
                },
                {
                    label: {
                        en: "Interval (seconds)",
                        nl: "Interval (seconden)",
                    },
                    name: "intervalSeconds",
                    type: "number",
                    required: false,
                    min: 1,
                    admin: {
                        condition: (_, siblingData) =>
                            siblingData?.timerMode === "emom",
                        description: {
                            en: "EMOM only. Default 60 (every minute). Use 120 for every 2 minutes.",
                            nl: "Alleen voor EMOM. Standaard 60 (elke minuut). Gebruik 120 voor elke 2 minuten.",
                        },
                    },
                },
                {
                    label: { en: "Number of rounds", nl: "Aantal rondes" },
                    name: "rounds",
                    type: "number",
                    required: false,
                    min: 1,
                    admin: {
                        condition: (_, siblingData) =>
                            siblingData?.timerMode === "rounds" ||
                            siblingData?.timerMode === "intervals",
                        description: {
                            en: "Intervals: how many times the whole round sequence is repeated. Leave empty to repeat until the time (minutes) runs out.",
                            nl: "Intervallen: hoe vaak de hele reeks rondes wordt herhaald. Laat leeg om te herhalen tot de tijd (minuten) op is.",
                        },
                    },
                },
                {
                    label: { en: "Round types", nl: "Rondetypes" },
                    name: "roundTypes",
                    type: "array",
                    required: false,
                    minRows: 1,
                    maxRows: 10,
                    labels: {
                        singular: { en: "Round type", nl: "Rondetype" },
                        plural: { en: "Round types", nl: "Rondetypes" },
                    },
                    admin: {
                        condition: (_, siblingData) =>
                            siblingData?.timerMode === "intervals",
                        description: {
                            en: "Intervals only. Add 1 to 10 rounds in the order they run, each with its own timer. Active rest is light movement: add its exercise to the exercise list, in order with the work rounds.",
                            nl: "Alleen voor intervallen. Voeg 1 tot 10 rondes toe in de volgorde waarin ze lopen, elk met een eigen timer. Actieve rust is lichte beweging: voeg de oefening hiervoor toe aan de oefeningenlijst, in volgorde met de werkrondes.",
                        },
                    },
                    fields: [
                        {
                            label: { en: "Type", nl: "Type" },
                            name: "type",
                            type: "select",
                            required: true,
                            defaultValue: "work",
                            options: [
                                {
                                    label: { en: "Work", nl: "Werk" },
                                    value: "work",
                                },
                                {
                                    label: { en: "Rest", nl: "Rust" },
                                    value: "rest",
                                },
                                {
                                    label: {
                                        en: "Active rest",
                                        nl: "Actieve rust",
                                    },
                                    value: "active_rest",
                                },
                            ],
                        },
                        {
                            label: {
                                en: "Time (seconds)",
                                nl: "Tijd (seconden)",
                            },
                            name: "seconds",
                            type: "number",
                            required: true,
                            min: 1,
                            admin: {
                                description: {
                                    en: "How long this round lasts, e.g. 40.",
                                    nl: "Hoe lang deze ronde duurt, bijv. 40.",
                                },
                            },
                        },
                    ],
                },
                {
                    label: { en: "Points of attention", nl: "POA's" },
                    name: "poa",
                    type: "text",
                    required: false,
                    admin: {
                        description: {
                            en: "Optional. Shown on the TV in the workout block popup, not on the lesson page.",
                            nl: "Optioneel. Getoond op de TV in het workoutblok-venster, niet op de lespagina.",
                        },
                    },
                },
                {
                    label: { en: "Exercises", nl: "Oefeningen" },
                    name: "exercises",
                    type: "array",
                    required: false,
                    labels: {
                        singular: { en: "Exercise", nl: "Oefening" },
                        plural: { en: "Exercises", nl: "Oefeningen" },
                    },
                    fields: [
                        {
                            label: { en: "Name", nl: "Naam" },
                            name: "name",
                            type: "text",
                            required: true,
                        },
                        {
                            label: { en: "Description", nl: "Omschrijving" },
                            name: "description",
                            type: "textarea",
                            required: false,
                        },
                        {
                            label: {
                                en: "Changes every round",
                                nl: "Wisselt per ronde",
                            },
                            name: "rotating",
                            type: "checkbox",
                            defaultValue: false,
                            admin: {
                                description: {
                                    en: 'AMRAP / rounds: exercises with this checked take turns, one per round ("Elke ronde wisselend"). The others are done every round.',
                                    nl: 'AMRAP / rondes: oefeningen met dit vinkje wisselen elkaar af, één per ronde ("Elke ronde wisselend"). De overige worden elke ronde gedaan.',
                                },
                            },
                        },
                    ],
                },
            ],
        },
    ],
};

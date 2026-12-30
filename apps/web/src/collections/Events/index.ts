import { isAdminOrCoach } from "@/access/isAdminOrCoach";
import { staffOnlyField } from "@/access/staffOnlyField";
import { staffOrPublished } from "@/access/staffOrPublished";
import { deleteRelatedRecords } from "@/hooks/deleteRelatedRecords";
import { generatePreviewPath } from "@/utilities/generatePreviewPath";
import { adminLanguage, message } from "@/utilities/messages";
import {
    BoldFeature,
    FixedToolbarFeature,
    HeadingFeature,
    InlineToolbarFeature,
    ItalicFeature,
    lexicalEditor,
    LinkFeature,
    OrderedListFeature,
    ParagraphFeature,
    UnderlineFeature,
    UnorderedListFeature,
} from "@payloadcms/richtext-lexical";
import { slugField, type CollectionConfig } from "payload";
import { offerEventSpotsOnEventChange } from "./hooks/offerEventSpotsOnEventChange";
import {
    keepPreviousStartDate,
    notifyParticipants,
} from "./hooks/notifyParticipants";
import {
    captureEventLiveState,
    revalidateEventTimelineOnChange,
    revalidateEventTimelineOnDelete,
} from "./hooks/revalidateEventTimelinePages";

const eventContentEditor = lexicalEditor({
    features: [
        ParagraphFeature(),
        HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
        BoldFeature(),
        ItalicFeature(),
        UnderlineFeature(),
        OrderedListFeature(),
        UnorderedListFeature(),
        LinkFeature({ enabledCollections: ["pages", "posts"] }),
        FixedToolbarFeature(),
        InlineToolbarFeature(),
    ],
});

const showSignupFields = (
    _data: unknown,
    siblingData: { signupEnabled?: boolean },
) => siblingData?.signupEnabled === true;

const isRescheduled = (
    _data: unknown,
    siblingData: { eventStatus?: string | null },
) => siblingData?.eventStatus === "rescheduled";

export const Events: CollectionConfig<"events"> = {
    slug: "events",
    labels: {
        singular: { en: "Event", nl: "Evenement" },
        plural: { en: "Events", nl: "Evenementen" },
    },
    access: {
        create: isAdminOrCoach,
        delete: isAdminOrCoach,
        read: staffOrPublished,
        readVersions: isAdminOrCoach,
        update: isAdminOrCoach,
    },
    admin: {
        useAsTitle: "title",
        defaultColumns: ["title", "eventType", "startsAt", "updatedAt"],
        description: {
            en: "Manage events such as running races, Hyrox and special events.",
            nl: "Beheer evenementen zoals hardloopwedstrijden, hyrox en speciale events.",
        },
        livePreview: {
            url: ({ data, req }) =>
                generatePreviewPath({
                    slug: data?.slug,
                    collection: "events",
                    req,
                }),
        },
        preview: (data, { req }) =>
            generatePreviewPath({
                slug: data?.slug as string,
                collection: "events",
                req,
            }),
    },
    hooks: {
        beforeDelete: [deleteRelatedRecords("event-registrations", "event")],
        beforeChange: [captureEventLiveState, keepPreviousStartDate],
        // notifyParticipants first, offerEventSpotsOnEventChange second: the last one clears
        // the live state they read.
        afterChange: [
            notifyParticipants,
            offerEventSpotsOnEventChange,
            revalidateEventTimelineOnChange,
        ],
        afterDelete: [revalidateEventTimelineOnDelete],
    },
    versions: {
        drafts: {
            autosave: false,
            schedulePublish: true,
        },
        maxPerDoc: 50,
    },
    fields: [
        {
            label: { en: "Title", nl: "Titel" },
            name: "title",
            type: "text",
            required: true,
        },
        {
            label: { en: "Description", nl: "Omschrijving" },
            name: "description",
            type: "textarea",
            required: false,
            admin: {
                description: {
                    en: "Short summary, shown in the timeline and at the top of the detail page.",
                    nl: "Korte samenvatting, getoond in de tijdlijn en bovenaan de detailpagina.",
                },
            },
        },
        {
            label: {
                en: "Detail page content",
                nl: "Inhoud detailpagina",
            },
            name: "content",
            type: "richText",
            required: false,
            editor: eventContentEditor,
        },
        {
            label: { en: "Type", nl: "Type" },
            name: "eventType",
            type: "select",
            required: true,
            options: [
                {
                    label: { en: "Running", nl: "Hardlopen" },
                    value: "running",
                },
                {
                    label: { en: "Hyrox", nl: "Hyrox" },
                    value: "hyrox",
                },
                {
                    label: { en: "Special", nl: "Speciaal" },
                    value: "special",
                },
            ],
        },
        {
            label: { en: "Banner image", nl: "Banner afbeelding" },
            name: "bannerImage",
            type: "upload",
            relationTo: "media",
            required: false,
        },
        {
            label: { en: "Start date", nl: "Startdatum" },
            name: "startsAt",
            type: "date",
            required: true,
            admin: {
                date: {
                    pickerAppearance: "dayAndTime",
                },
            },
        },
        {
            label: { en: "End date", nl: "Einddatum" },
            name: "endsAt",
            type: "date",
            required: false,
            admin: {
                date: {
                    pickerAppearance: "dayAndTime",
                },
            },
            validate: (value, { siblingData, req }) => {
                const startsAt = (siblingData as { startsAt?: string | null })
                    ?.startsAt;

                if (!value || !startsAt) return true;

                const end = new Date(value).getTime();
                const start = new Date(startsAt).getTime();

                if (Number.isNaN(end) || Number.isNaN(start)) return true;

                return (
                    end >= start ||
                    message(adminLanguage(req?.headers), "eventEndsBeforeStart")
                );
            },
        },
        {
            label: { en: "Status", nl: "Status" },
            name: "eventStatus",
            type: "select",
            defaultValue: "scheduled",
            options: [
                {
                    label: { en: "Going ahead", nl: "Gaat door" },
                    value: "scheduled",
                },
                {
                    label: { en: "Moved to a new date", nl: "Verplaatst" },
                    value: "rescheduled",
                },
                {
                    label: { en: "Cancelled", nl: "Geannuleerd" },
                    value: "cancelled",
                },
            ],
            admin: {
                isClearable: false,
                description: {
                    en: "Shown on the website and to search engines. Moved: also change the start date. Cancelled: sign-up closes. Everyone who signed up gets an email as soon as you publish.",
                    nl: "Zichtbaar op de website en voor zoekmachines. Verplaatst: pas ook de startdatum aan. Geannuleerd: de inschrijving sluit. Iedereen die is ingeschreven, krijgt een e-mail zodra je publiceert.",
                },
            },
        },
        {
            label: {
                en: "Original start date",
                nl: "Oorspronkelijke startdatum",
            },
            name: "previousStartsAt",
            type: "date",
            required: false,
            admin: {
                condition: isRescheduled,
                description: {
                    en: "Empty = the date before you changed it.",
                    nl: "Leeg = de datum van voor je wijziging.",
                },
                date: {
                    pickerAppearance: "dayAndTime",
                },
            },
        },
        {
            label: { en: "Location", nl: "Locatie" },
            name: "location",
            type: "text",
            required: false,
            admin: {
                description: {
                    en: "Name of the place. Empty = Sportlab.",
                    nl: "Naam van de plek. Leeg = Sportlab.",
                },
            },
        },
        {
            label: { en: "Address", nl: "Adres" },
            name: "address",
            type: "group",
            admin: {
                description: {
                    en: "Only for an event somewhere else. Empty = the address of Sportlab.",
                    nl: "Alleen voor een evenement op een andere plek. Leeg = het adres van Sportlab.",
                },
            },
            fields: [
                {
                    label: {
                        en: "Street + house number",
                        nl: "Straat + huisnummer",
                    },
                    name: "streetAddress",
                    type: "text",
                },
                {
                    label: { en: "Postal code", nl: "Postcode" },
                    name: "postalCode",
                    type: "text",
                },
                {
                    label: { en: "City", nl: "Stad" },
                    name: "addressLocality",
                    type: "text",
                },
            ],
        },
        {
            label: {
                en: "Sign-up on the website",
                nl: "Inschrijven via de website",
            },
            name: "signupEnabled",
            type: "checkbox",
            defaultValue: false,
            admin: {
                description: {
                    en: "Let visitors sign up for this event on the website.",
                    nl: "Laat bezoekers zich via de website inschrijven voor dit evenement.",
                },
            },
        },
        {
            label: { en: "Capacity", nl: "Capaciteit" },
            name: "capacity",
            type: "number",
            required: false,
            min: 1,
            admin: {
                condition: showSignupFields,
                description: {
                    en: "Empty = unlimited.",
                    nl: "Leeg = onbeperkt.",
                },
            },
        },
        {
            label: { en: "Signup opens from", nl: "Inschrijven geopend vanaf" },
            name: "signupOpenAt",
            type: "date",
            required: false,
            admin: {
                condition: showSignupFields,
                date: {
                    pickerAppearance: "dayAndTime",
                },
            },
        },
        {
            label: {
                en: "Signup closes from",
                nl: "Inschrijven gesloten vanaf",
            },
            name: "signupCloseAt",
            type: "date",
            required: false,
            admin: {
                condition: showSignupFields,
                description: {
                    en: "Empty = until the event starts.",
                    nl: "Leeg = tot de start van het evenement.",
                },
                date: {
                    pickerAppearance: "dayAndTime",
                },
            },
            validate: (value, { siblingData, req }) => {
                const signupOpenAt = (
                    siblingData as { signupOpenAt?: string | null }
                )?.signupOpenAt;

                if (!value || !signupOpenAt) return true;

                const close = new Date(value).getTime();
                const open = new Date(signupOpenAt).getTime();

                if (Number.isNaN(close) || Number.isNaN(open)) return true;

                return (
                    close > open ||
                    message(
                        adminLanguage(req?.headers),
                        "signupClosesBeforeOpen",
                    )
                );
            },
        },
        {
            label: { en: "Registrations", nl: "Inschrijvingen" },
            name: "registrations",
            type: "join",
            collection: "event-registrations",
            on: "event",
            defaultSort: "-createdAt",
            access: { read: staffOnlyField },
            admin: {
                allowCreate: false,
                defaultColumns: [
                    "guestFirstName",
                    "guestLastName",
                    "user",
                    "status",
                    "createdAt",
                ],
            },
        },
        slugField({
            required: false,
            useAsSlug: "title",
        }),
    ],
};

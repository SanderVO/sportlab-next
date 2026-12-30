import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import type {
    Access,
    CollectionBeforeValidateHook,
    CollectionConfig,
    Field,
} from "payload";

import { MEASUREMENT_LIMITS, type MeasurementInput } from "./limits";

const isAuthenticated: Access = ({ req: { user } }) => Boolean(user);

const ownRecords: Access = ({ req: { user } }) => {
    if (!user) {
        return false;
    }

    return { user: { equals: user.id } };
};

/** Coaches and admins may read every measurement, members only their own. Nobody but the owner may write. */
const readOwnOrStaff: Access = ({ req: { user } }) => {
    if (!user) {
        return false;
    }

    const roles = rolesOf(user);

    if (roles.includes(RolesEnum.ADMIN) || roles.includes(RolesEnum.COACH)) {
        return true;
    }

    return { user: { equals: user.id } };
};

const relationId = (value: unknown): unknown =>
    value && typeof value === "object" && "id" in value
        ? (value as { id: unknown }).id
        : value;

/** Ownership is never taken from the request body. */
const enforceOwner: CollectionBeforeValidateHook = ({
    data,
    operation,
    originalDoc,
    req,
}) => {
    if (!data) {
        return data;
    }

    if (operation === "create" && req.user) {
        return { ...data, user: req.user.id };
    }

    if (operation === "update" && originalDoc) {
        return { ...data, user: relationId(originalDoc.user) };
    }

    return data;
};

/**
 * BMI = kg / m², derived unless the user entered the value from their own scale. On an update
 * Payload has already merged the stored document into `data`, so "not sent" shows as "the same".
 */
const deriveBmi: CollectionBeforeValidateHook = ({ data, originalDoc }) => {
    if (!data) return data;

    const { height, weight, bmi } = data;

    if (originalDoc) {
        const sameBody =
            height === originalDoc.height && weight === originalDoc.weight;
        const newBmi = typeof bmi === "number" && bmi !== originalDoc.bmi;

        // A stored (possibly manual) BMI only changes when height or weight does.
        if (sameBody || newBmi) return data;
    } else if (typeof bmi === "number") {
        return data;
    }

    if (typeof height !== "number" || typeof weight !== "number") {
        // The old BMI belonged to a height or weight that was cleared.
        return originalDoc ? { ...data, bmi: null } : data;
    }

    const meters = height / 100;

    return { ...data, bmi: Math.round((weight / (meters * meters)) * 10) / 10 };
};

const measurementField = (
    name: MeasurementInput | "bmi",
    label: { en: string; nl: string },
    unit: string,
    { min, max }: { min: number; max: number },
): Field => ({
    name,
    type: "number",
    label,
    required: false,
    min,
    max,
    admin: { description: { en: unit, nl: unit } },
});

export const HealthMeasurements: CollectionConfig = {
    slug: "health-measurements",
    labels: {
        singular: { en: "Health measurement", nl: "Gezondheidsmeting" },
        plural: { en: "Health measurements", nl: "Gezondheidsmetingen" },
    },
    // Only used by the member dashboard, so it stays out of the CMS and the GraphQL API.
    admin: { hidden: true },
    custom: { dashboardOnly: true },
    graphQL: false,
    access: {
        create: isAuthenticated,
        read: readOwnOrStaff,
        update: ownRecords,
        delete: ownRecords,
    },
    defaultSort: "-measuredAt",
    hooks: {
        beforeValidate: [enforceOwner, deriveBmi],
    },
    fields: [
        {
            name: "user",
            type: "relationship",
            relationTo: "users",
            required: true,
            index: true,
            label: { en: "User", nl: "Gebruiker" },
        },
        {
            name: "measuredAt",
            type: "date",
            required: true,
            defaultValue: () => new Date().toISOString(),
            label: { en: "Measured at", nl: "Gemeten op" },
        },
        measurementField(
            "height",
            { en: "Height", nl: "Lengte" },
            "cm",
            MEASUREMENT_LIMITS.height,
        ),
        measurementField(
            "weight",
            { en: "Weight", nl: "Gewicht" },
            "kg",
            MEASUREMENT_LIMITS.weight,
        ),
        measurementField(
            "bodyFatPercentage",
            { en: "Body fat", nl: "Vetpercentage" },
            "%",
            MEASUREMENT_LIMITS.bodyFatPercentage,
        ),
        measurementField(
            "muscleMass",
            { en: "Muscle mass", nl: "Spiermassa" },
            "kg",
            MEASUREMENT_LIMITS.muscleMass,
        ),
        measurementField(
            "visceralFat",
            { en: "Visceral fat", nl: "Visceraal vet" },
            "rating",
            MEASUREMENT_LIMITS.visceralFat,
        ),
        measurementField(
            "boneMass",
            { en: "Bone mass", nl: "Botmassa" },
            "kg",
            MEASUREMENT_LIMITS.boneMass,
        ),
        measurementField("bmi", { en: "BMI", nl: "BMI" }, "kg/m²", {
            min: 5,
            max: 100,
        }),
        measurementField(
            "bmr",
            { en: "BMR", nl: "Basaal metabolisme (BMR)" },
            "kcal / day",
            MEASUREMENT_LIMITS.bmr,
        ),
        measurementField(
            "metabolicAge",
            { en: "Metabolic age", nl: "Metabolische leeftijd" },
            "years",
            MEASUREMENT_LIMITS.metabolicAge,
        ),
        measurementField(
            "bodyWaterPercentage",
            { en: "Body water", nl: "Vochtpercentage" },
            "%",
            MEASUREMENT_LIMITS.bodyWaterPercentage,
        ),
    ],
    // Serves the development graph: one user's measurements in date order.
    indexes: [{ fields: ["user", "measuredAt"] }],
};

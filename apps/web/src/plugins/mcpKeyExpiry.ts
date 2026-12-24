import { APIError, type Field } from "payload";

import type { PayloadMcpApiKey } from "@/payload-types";

const oneYearAfter = (date: Date) => {
    const result = new Date(date);
    result.setFullYear(result.getFullYear() + 1);
    return result;
};

/** Every MCP key ends: after a year, or earlier when its owner or an admin chooses so. */
export const mcpKeyExpiryField: Field = {
    name: "expiresAt",
    type: "date",
    label: { en: "Valid until", nl: "Geldig tot" },
    defaultValue: () => oneYearAfter(new Date()).toISOString(),
    validate: (value, { req }) => {
        // A day of slack for time zones and forms that stay open.
        const latest = oneYearAfter(new Date(Date.now() + 24 * 60 * 60 * 1000));

        if (!value || new Date(value as unknown as string) <= latest) {
            return true;
        }

        return req.i18n?.language === "nl"
            ? "Een sleutel is maximaal een jaar geldig."
            : "A key is valid for a year at most.";
    },
    admin: {
        position: "sidebar",
        date: { pickerAppearance: "dayOnly", displayFormat: "d MMM yyyy" },
        description: {
            en: "A year at most. The key also stops working when its user gets a new password or is deactivated.",
            nl: "Maximaal een jaar. De sleutel werkt ook niet meer als de gebruiker een nieuw wachtwoord krijgt of op inactief wordt gezet.",
        },
    },
};

/** Keys from before this field existed end a year after they were made. */
export const refuseExpiredMcpKey = ({
    createdAt,
    expiresAt,
}: Pick<PayloadMcpApiKey, "createdAt" | "expiresAt">) => {
    const end = expiresAt
        ? new Date(expiresAt)
        : oneYearAfter(new Date(createdAt));

    if (end <= new Date()) {
        throw new APIError("Unauthorized", 401, undefined, true);
    }
};

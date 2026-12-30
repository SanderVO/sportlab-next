import { partsInTimeZone } from "@/utilities/creditPeriod";

/** The year it is now at the gym. */
export const gymYear = (now = new Date()): number => partsInTimeZone(now).year;

/** "3 november", with the year when it isn't `year`: "3 november 2025". */
export const dayMonth = (date: Date, year = gymYear()) =>
    ({
        day: "numeric",
        month: "long",
        year: partsInTimeZone(date).year === year ? undefined : "numeric",
    }) as const;

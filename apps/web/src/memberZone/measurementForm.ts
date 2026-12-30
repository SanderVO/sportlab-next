/** The measurement form's rules, shared by the form and the server action that saves it. */
import {
    MEASUREMENT_LIMITS,
    type MeasurementInput,
} from "@/collections/HealthMeasurements/limits";
import { zonedMidnight } from "@/utilities/creditPeriod";
import { dayKey } from "./calendar";

export type { MeasurementInput };

/** Everything a measurement holds: BMI is worked out from height and weight, never asked. */
export type MeasurementValue = MeasurementInput | "bmi";

export const MEASUREMENT_INPUTS = Object.keys(
    MEASUREMENT_LIMITS,
) as MeasurementInput[];

/** What was typed, per field. The date is "2026-11-03". */
export type MeasurementFormValues = {
    date: string;
} & Partial<Record<MeasurementInput, string>>;

export type MeasurementErrorKey = MeasurementInput | "date" | "empty" | "bmi";

export type ParsedMeasurement =
    | { ok: false; errors: MeasurementErrorKey[] }
    | {
          ok: true;
          measuredAt: Date;
          values: Record<MeasurementInput, number | null>;
      };

/** "68,4" and "68.4" are the same number. Null when it isn't one. */
const parseDecimal = (text: string): number | null =>
    /^\d+([.,]\d+)?$/.test(text) ? Number(text.replace(",", ".")) : null;

const HALF_DAY_MS = 12 * 60 * 60 * 1000;

/** Noon on that day by the gym's calendar, or now when it is today. Null for no or a future date. */
const parseDate = (value: string, now: Date): Date | null => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (!match) return null;

    const midnight = zonedMidnight(
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
    );
    const today = dayKey(now);

    // 31 February rolls over to March: not the day that was typed. Keys compare as text.
    if (dayKey(midnight) !== value || value < "1900-01-01" || value > today) {
        return null;
    }

    return value === today ? now : new Date(midnight.getTime() + HALF_DAY_MS);
};

export const parseMeasurement = (
    form: MeasurementFormValues,
    now = new Date(),
): ParsedMeasurement => {
    const errors: MeasurementErrorKey[] = [];
    const measuredAt = parseDate(form.date, now);

    if (!measuredAt) errors.push("date");

    const values = {} as Record<MeasurementInput, number | null>;

    for (const input of MEASUREMENT_INPUTS) {
        const text = form[input]?.trim() ?? "";
        const { min, max } = MEASUREMENT_LIMITS[input];
        const value = text === "" ? null : parseDecimal(text);

        if (text !== "" && (value === null || value < min || value > max)) {
            errors.push(input);
        }

        values[input] = value;
    }

    if (errors.length === 0) {
        const { height, weight } = values;

        // The height is remembered from last time, so on its own it is no measurement.
        if (
            MEASUREMENT_INPUTS.every(
                (input) => input === "height" || values[input] === null,
            )
        ) {
            errors.push("empty");
        } else if (height !== null && weight !== null) {
            const bmi = weight / (height / 100) ** 2;

            if (bmi < 5 || bmi > 100) errors.push("bmi");
        }
    }

    return errors.length > 0 || !measuredAt
        ? { ok: false, errors }
        : { ok: true, measuredAt, values };
};

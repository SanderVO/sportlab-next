import { useFormatter, useTranslations } from "next-intl";

import type { MeasurementValue } from "@/memberZone/measurementForm";
import { dayMonth } from "@/memberZone/dayMonth";

/** How measurement values and dates read, with a real minus sign and the unit behind the number. */
export const useMeasurementFormat = (today: string) => {
    const t = useTranslations("measurements");
    const format = useFormatter();

    const unitOf = (value: MeasurementValue): string | undefined => {
        switch (value) {
            case "weight":
            case "muscleMass":
            case "boneMass":
                return "kg";
            case "bodyFatPercentage":
            case "bodyWaterPercentage":
                return "%";
            case "height":
                return "cm";
            case "bmr":
                return t("kcal");
            case "metabolicAge":
                return t("years");
            case "bmi":
            case "visceralFat":
                return undefined;
        }
    };

    const withUnit = (
        value: MeasurementValue,
        amount: number,
        isChange = false,
    ): string => {
        const unit = unitOf(value);
        const text = format
            .number(amount, {
                maximumFractionDigits: 1,
                signDisplay: isChange ? "exceptZero" : "auto",
            })
            .replace("-", "−");

        if (!unit) return text;

        return unit === "%" ? `${text}%` : `${text} ${unit}`;
    };

    const longDate = (date: string): string =>
        format.dateTime(
            new Date(date),
            dayMonth(new Date(date), Number(today.slice(0, 4))),
        );

    return { unitOf, withUnit, longDate };
};

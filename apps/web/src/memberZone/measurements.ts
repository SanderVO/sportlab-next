/** The health measurements of one member, server only. Never read them for anyone else. */
import type { MemberZoneContext } from "@/memberZone/lessons";
import type { MeasurementValue } from "@/memberZone/measurementForm";
import type { HealthMeasurement, User } from "@/payload-types";
import { cache } from "react";

export type MeasurementMetric = "weight" | "bodyFatPercentage" | "muscleMass";

/** The latest value of one metric, with the change since the time before. */
export type MeasurementStat = {
    metric: MeasurementMetric;
    /** Null when it was never measured. */
    value: number | null;
    change: { amount: number; since: string } | null;
};

export type MeasurementOverview = {
    measuredAt: string;
    stats: MeasurementStat[];
    /** The latest weights, oldest first, for the line. */
    weights: Array<{ measuredAt: string; weight: number }>;
};

const METRICS: MeasurementMetric[] = [
    "weight",
    "bodyFatPercentage",
    "muscleMass",
];

/** How many measurements the weight line shows. */
const LINE_LENGTH = 6;

/** The latest measurements, or null when there are none yet. */
export const getMeasurementOverview = cache(
    async (
        { payload, req }: MemberZoneContext,
        user: User,
    ): Promise<MeasurementOverview | null> => {
        const { docs } = await payload.find({
            collection: "health-measurements",
            where: { user: { equals: user.id } },
            select: {
                measuredAt: true,
                weight: true,
                bodyFatPercentage: true,
                muscleMass: true,
            },
            sort: "-measuredAt",
            limit: LINE_LENGTH,
            pagination: false,
            depth: 0,
            overrideAccess: true,
            req,
        });
        const measurements = docs as Array<
            Pick<HealthMeasurement, "measuredAt" | MeasurementMetric>
        >;

        if (measurements.length === 0) return null;

        return {
            measuredAt: measurements[0].measuredAt,
            // Not every measurement has every metric, so compare the last two that do.
            stats: METRICS.map((metric): MeasurementStat => {
                const [latest, previous] = measurements.flatMap(
                    ({ measuredAt, [metric]: value }) =>
                        typeof value === "number"
                            ? [{ measuredAt, value }]
                            : [],
                );

                return {
                    metric,
                    value: latest?.value ?? null,
                    change:
                        latest && previous
                            ? {
                                  amount: latest.value - previous.value,
                                  since: previous.measuredAt,
                              }
                            : null,
                };
            }),
            weights: measurements
                .flatMap(({ measuredAt, weight }) =>
                    typeof weight === "number" ? [{ measuredAt, weight }] : [],
                )
                .reverse(),
        };
    },
);

/** One measurement with every value, for the list, the line and the form. */
export type Measurement = {
    id: number;
    measuredAt: string;
} & Record<MeasurementValue, number | null>;

/** Every measurement of the member, newest first. */
export const getMeasurements = cache(
    async (
        { payload, req }: MemberZoneContext,
        user: User,
    ): Promise<Measurement[]> => {
        const { docs } = await payload.find({
            collection: "health-measurements",
            where: { user: { equals: user.id } },
            sort: "-measuredAt",
            pagination: false,
            depth: 0,
            overrideAccess: true,
            req,
        });

        return docs.map((doc): Measurement => ({
            id: doc.id,
            measuredAt: doc.measuredAt,
            height: doc.height ?? null,
            weight: doc.weight ?? null,
            bodyFatPercentage: doc.bodyFatPercentage ?? null,
            muscleMass: doc.muscleMass ?? null,
            bmi: doc.bmi ?? null,
            visceralFat: doc.visceralFat ?? null,
            boneMass: doc.boneMass ?? null,
            bmr: doc.bmr ?? null,
            metabolicAge: doc.metabolicAge ?? null,
            bodyWaterPercentage: doc.bodyWaterPercentage ?? null,
        }));
    },
);

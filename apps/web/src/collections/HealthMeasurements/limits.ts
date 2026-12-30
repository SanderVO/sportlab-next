/** The values of a health measurement a member can enter, with the limits the server accepts. */
export const MEASUREMENT_LIMITS = {
    height: { min: 50, max: 250 },
    weight: { min: 20, max: 400 },
    bodyFatPercentage: { min: 1, max: 80 },
    muscleMass: { min: 5, max: 200 },
    visceralFat: { min: 1, max: 59 },
    boneMass: { min: 0.5, max: 10 },
    bmr: { min: 500, max: 6000 },
    metabolicAge: { min: 5, max: 120 },
    bodyWaterPercentage: { min: 10, max: 90 },
} as const;

export type MeasurementInput = keyof typeof MEASUREMENT_LIMITS;

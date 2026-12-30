"use server";

import { isSameDay } from "@/memberZone/calendar";
import {
    parseMeasurement,
    type MeasurementFormValues,
} from "@/memberZone/measurementForm";
import type { User } from "@/payload-types";
import { message } from "@/utilities/messages";
import {
    actionError,
    getLessonActionContext,
    memberOf,
    refreshMemberZone,
    type ActionResult,
} from "./lessonActionContext";

type ActionContext = Awaited<ReturnType<typeof getLessonActionContext>>;

/** Runs a change of the signed-in member's own measurements and refreshes the page. */
const changeMeasurements = async (
    change: (context: ActionContext, user: User) => Promise<void>,
): Promise<ActionResult> => {
    const context = await getLessonActionContext();
    const user = memberOf(context.user);

    if (!user) {
        return { ok: false, error: message(context.language, "notSignedIn") };
    }

    try {
        await change(context, user);
        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return actionError(error, context.language);
    }
};

/**
 * Adds a measurement, or changes one when `id` is given. The form checks the same rules first and
 * says what is wrong; access control keeps members to their own measurements.
 */
export const saveMeasurement = async (
    id: number | null,
    form: MeasurementFormValues,
): Promise<ActionResult> =>
    changeMeasurements(async ({ payload }, user) => {
        const parsed = parseMeasurement(form);

        if (!parsed.ok) throw new TypeError("Invalid measurement");

        const { measuredAt, values } = parsed;
        const access = { overrideAccess: false, user } as const;

        if (id === null) {
            await payload.create({
                collection: "health-measurements",
                data: {
                    ...values,
                    user: user.id,
                    measuredAt: measuredAt.toISOString(),
                },
                ...access,
            });
            return;
        }

        const stored = await payload.findByID({
            collection: "health-measurements",
            id,
            depth: 0,
            ...access,
        });
        const keepsDay = isSameDay(new Date(stored.measuredAt), measuredAt);

        await payload.update({
            collection: "health-measurements",
            id,
            data: {
                ...values,
                // The form only has the day: the same day keeps its time.
                measuredAt: keepsDay
                    ? stored.measuredAt
                    : measuredAt.toISOString(),
            },
            ...access,
        });
    });

export const deleteMeasurement = async (id: number): Promise<ActionResult> =>
    changeMeasurements(async ({ payload }, user) => {
        await payload.delete({
            collection: "health-measurements",
            id,
            overrideAccess: false,
            user,
        });
    });

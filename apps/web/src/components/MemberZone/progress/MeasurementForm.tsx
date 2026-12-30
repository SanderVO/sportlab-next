"use client";

import { ChevronDown } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import React, { useEffect, useRef, useState } from "react";

import {
    deleteMeasurement,
    saveMeasurement,
} from "@/actions/MeasurementActions";
import { MEASUREMENT_LIMITS } from "@/collections/HealthMeasurements/limits";
import { dayKey } from "@/memberZone/calendar";
import {
    parseMeasurement,
    type MeasurementErrorKey,
    type MeasurementFormValues,
    type MeasurementInput,
} from "@/memberZone/measurementForm";
import type { Measurement } from "@/memberZone/measurements";
import { cn } from "@/utilities/ui";
import { ConfirmDialog } from "../ConfirmDialog";
import { FormError, TextField } from "../Fields";
import { Card } from "../Page";
import { buttonClasses, focusRing, linkClasses } from "../styles";
import { useMeasurementFormat } from "./useMeasurementFormat";

const MAIN_INPUTS = [
    "weight",
    "bodyFatPercentage",
    "muscleMass",
] as const satisfies readonly MeasurementInput[];

const MORE_INPUTS = [
    "height",
    "visceralFat",
    "boneMass",
    "bmr",
    "metabolicAge",
    "bodyWaterPercentage",
] as const satisfies readonly MeasurementInput[];

const isMoreInput = (key: string) => MORE_INPUTS.some((input) => input === key);

/** Phones: equal buttons over the full width (`.app-m .app-actions`). */
const actionClasses = "max-md:h-12 max-md:flex-1";

/** Adds a measurement, or changes or deletes `measurement`. Takes the place of the list. */
export function MeasurementForm({
    measurement,
    lastHeight,
    today,
    onClose,
    onDone,
}: {
    measurement: Measurement | null;
    /** From the last measurement that has one, so it is asked once. */
    lastHeight: number | null;
    /** "2026-11-03" by the gym's calendar. */
    today: string;
    onClose: () => void;
    onDone: (what: "saved" | "deleted") => void;
}) {
    const t = useTranslations("measurements");
    const common = useTranslations("common");
    const format = useFormatter();
    const locale = useLocale();
    const { unitOf, longDate } = useMeasurementFormat(today);
    const formRef = useRef<HTMLFormElement>(null);
    const [form, setForm] = useState<MeasurementFormValues>(() => {
        // Every digit that was stored, with the language's own comma or point.
        const text = (value: number | null) =>
            value === null
                ? ""
                : value.toLocaleString(locale, {
                      maximumFractionDigits: 10,
                      useGrouping: false,
                  });
        const inputs = [...MAIN_INPUTS, ...MORE_INPUTS].map((input) => [
            input,
            text(measurement?.[input] ?? null),
        ]);

        return {
            ...(Object.fromEntries(inputs) as Record<MeasurementInput, string>),
            ...(!measurement && { height: text(lastHeight) }),
            date: measurement
                ? dayKey(new Date(measurement.measuredAt))
                : today,
        };
    });
    const [errors, setErrors] = useState<MeasurementErrorKey[]>([]);
    const [formError, setFormError] = useState<string | null>(null);
    const [moreOpen, setMoreOpen] = useState(
        () =>
            measurement !== null &&
            MORE_INPUTS.some(
                (input) => input !== "height" && measurement[input] !== null,
            ),
    );
    const [saving, setSaving] = useState(false);
    const [asksDelete, setAsksDelete] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    // To the first field that needs attention, once it is on screen.
    useEffect(() => {
        if (errors.length > 0) {
            formRef.current
                ?.querySelector<HTMLInputElement>("[aria-invalid]")
                ?.focus();
        }
    }, [errors]);

    const errorText = (key: MeasurementErrorKey): string => {
        if (key === "date" || key === "empty" || key === "bmi") {
            return t(`errors.${key}`);
        }

        const { min, max } = MEASUREMENT_LIMITS[key];

        return t(`errors.${key}`, {
            min: format.number(min),
            max: format.number(max, { useGrouping: false }),
        });
    };

    const errorOf = (input: MeasurementInput): string | null => {
        if (errors.includes(input)) return errorText(input);

        return input === "height" && errors.includes("bmi")
            ? errorText("bmi")
            : null;
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setFormError(null);

        const parsed = parseMeasurement(form);

        if (!parsed.ok) {
            setErrors(parsed.errors);
            if (parsed.errors.includes("empty")) {
                setFormError(errorText("empty"));
            }
            if (
                parsed.errors.some((key) => key === "bmi" || isMoreInput(key))
            ) {
                setMoreOpen(true);
            }
            return;
        }

        setErrors([]);
        setSaving(true);

        const result = await saveMeasurement(
            measurement?.id ?? null,
            form,
        ).catch(() => ({ ok: false, error: common("genericError") }) as const);

        if (result.ok) {
            onDone("saved");
            return;
        }

        setSaving(false);
        setFormError(result.error);
    };

    const handleDelete = async () => {
        if (!measurement) return;

        setDeleteError(null);

        const result = await deleteMeasurement(measurement.id).catch(
            () => ({ ok: false, error: common("genericError") }) as const,
        );

        if (result.ok) onDone("deleted");
        else setDeleteError(result.error);
    };

    const field = (input: MeasurementInput) => (
        <TextField
            key={input}
            label={t(`metrics.${input}`)}
            name={input}
            inputMode="decimal"
            autoComplete="off"
            unit={unitOf(input)}
            hint={input === "height" ? t("heightHint") : undefined}
            value={form[input] ?? ""}
            onChange={(event) =>
                setForm({ ...form, [input]: event.target.value })
            }
            error={errorOf(input)}
        />
    );
    const gridClasses =
        "grid items-start gap-space-16 grid-cols-3 max-md:grid-cols-1";

    return (
        <Card
            id="measurements"
            title={measurement ? t("editTitle") : t("newTitle")}
        >
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-space-16"
            >
                <div className="max-w-80 max-md:max-w-none">
                    <TextField
                        label={t("date")}
                        name="date"
                        type="date"
                        max={today}
                        required
                        value={form.date}
                        onChange={(event) =>
                            setForm({ ...form, date: event.target.value })
                        }
                        error={
                            errors.includes("date") ? errorText("date") : null
                        }
                        className="min-w-0 appearance-none dark-theme:scheme-dark"
                    />
                </div>
                <div className={gridClasses}>{MAIN_INPUTS.map(field)}</div>
                <details
                    open={moreOpen}
                    onToggle={(event) => setMoreOpen(event.currentTarget.open)}
                    className="group"
                >
                    <summary
                        className={cn(
                            "flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-sm type-button text-text-strong [&::-webkit-details-marker]:hidden",
                            focusRing,
                        )}
                    >
                        {t("more")}
                        <ChevronDown
                            size={18}
                            strokeWidth={1.75}
                            aria-hidden
                            className="flex-none group-open:rotate-180"
                        />
                    </summary>
                    <div className={cn(gridClasses, "pt-3")}>
                        {MORE_INPUTS.map(field)}
                    </div>
                </details>
                <p className="m-0 type-app-meta text-text-muted">
                    {t("fillIn")}
                </p>
                {formError && <FormError>{formError}</FormError>}
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className={buttonClasses("ghost-light", actionClasses)}
                    >
                        {t("cancel")}
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className={buttonClasses("ink", actionClasses)}
                    >
                        {saving ? common("busy") : t("save")}
                    </button>
                </div>
                {measurement && (
                    <button
                        type="button"
                        onClick={() => setAsksDelete(true)}
                        disabled={saving}
                        className={linkClasses(
                            "min-h-11 cursor-pointer self-start border-0 bg-transparent p-0 type-button",
                        )}
                    >
                        {t("delete")}
                    </button>
                )}
            </form>
            {measurement && (
                <ConfirmDialog
                    open={asksDelete}
                    onClose={() => {
                        setAsksDelete(false);
                        setDeleteError(null);
                    }}
                    title={t("deleteTitle")}
                    cancelLabel={t("deleteBack")}
                    confirmLabel={t("deleteConfirm")}
                    onConfirm={handleDelete}
                    error={deleteError}
                >
                    <p className="m-0 type-web-small text-text-body">
                        {t("deleteText", {
                            date: longDate(measurement.measuredAt),
                        })}
                    </p>
                </ConfirmDialog>
            )}
        </Card>
    );
}

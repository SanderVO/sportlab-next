"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import type { MeasurementValue } from "@/memberZone/measurementForm";
import type { Measurement } from "@/memberZone/measurements";
import { cn } from "@/utilities/ui";
import { ChipGroup } from "../ChipGroup";
import { HistoryRow } from "../HistoryRow";
import { Card } from "../Page";
import { buttonClasses, focusRing } from "../styles";
import { MeasurementForm } from "./MeasurementForm";
import { EmptyProgress } from "./ProgressStats";
import { useMeasurementFormat } from "./useMeasurementFormat";
import { trendOf, ValueLine } from "./ValueLine";

/** In the order of the chips. Height is only there for the BMI. */
const CHOICES = [
    "weight",
    "bodyFatPercentage",
    "muscleMass",
    "bmi",
    "visceralFat",
    "boneMass",
    "bmr",
    "metabolicAge",
    "bodyWaterPercentage",
] as const satisfies readonly MeasurementValue[];

type Choice = (typeof CHOICES)[number];

const LINE_LENGTH = 6;
const LIST_LENGTH = 10;

/** Measurements: one value at a time with its line and history, and the form to add or change one. */
export function Measurements({
    measurements,
    today,
}: {
    /** Newest first. */
    measurements: Measurement[];
    /** "2026-11-03" by the gym's calendar. */
    today: string;
}) {
    const t = useTranslations("measurements");
    const { withUnit, longDate } = useMeasurementFormat(today);
    const [chosen, setChosen] = useState<Choice>("weight");
    const [shown, setShown] = useState(LIST_LENGTH);
    /** The form: a measurement to change, "new", or the list. */
    const [editing, setEditing] = useState<Measurement | "new" | null>(null);
    const [message, setMessage] = useState("");
    const blockRef = useRef<HTMLDivElement>(null);
    const wasEditing = useRef(false);

    // The form and the list take each other's place: keep the focus in this block.
    useEffect(() => {
        const isEditing = editing !== null;

        if (isEditing !== wasEditing.current) blockRef.current?.focus();
        wasEditing.current = isEditing;
    }, [editing]);

    const addButton = (
        <button
            type="button"
            onClick={() => {
                setMessage("");
                setEditing("new");
            }}
            className={buttonClasses("ghost-light")}
        >
            {t("add")}
        </button>
    );

    const list = () => {
        const choices = CHOICES.filter((choice) =>
            measurements.some((measurement) => measurement[choice] !== null),
        );
        // The chosen value can be gone after a change or deletion.
        const value = choices.includes(chosen) ? chosen : choices[0];

        if (!value) {
            return (
                <EmptyProgress
                    title={t("title")}
                    action={<div>{addButton}</div>}
                />
            );
        }

        const history = measurements.flatMap((measurement) => {
            const amount = measurement[value];

            return amount === null ? [] : [{ measurement, amount }];
        });
        const line = history.slice(0, LINE_LENGTH).toReversed();
        const first = line[0];
        const last = line[line.length - 1];
        const metric = t(`metrics.${value}`);

        return (
            <Card id="measurements" title={t("title")} aside={addButton}>
                <ChipGroup
                    ariaLabel={t("choose")}
                    options={choices.map((choice) => ({
                        value: choice,
                        label: t(`metrics.${choice}`),
                    }))}
                    value={value}
                    onChange={(next) => {
                        const choice = CHOICES.find((item) => item === next);

                        if (choice) setChosen(choice);
                        setShown(LIST_LENGTH);
                    }}
                />
                {line.length > 1 && (
                    <ValueLine
                        byDate
                        caption={t("line", {
                            metric,
                            count: String(line.length),
                        })}
                        label={t("trend", {
                            metric,
                            direction: trendOf(first.amount, last.amount),
                            from: withUnit(value, first.amount),
                            fromDate: longDate(first.measurement.measuredAt),
                            to: withUnit(value, last.amount),
                            toDate: longDate(last.measurement.measuredAt),
                        })}
                        points={line.map(({ measurement, amount }) => ({
                            measuredAt: measurement.measuredAt,
                            value: amount,
                        }))}
                    />
                )}
                <ul className="m-0 flex list-none flex-col p-0">
                    {history
                        .slice(0, shown)
                        .map(({ measurement, amount }, index) => {
                            const previous = history[index + 1];

                            return (
                                <li
                                    key={measurement.id}
                                    className="border-t border-line"
                                >
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMessage("");
                                            setEditing(measurement);
                                        }}
                                        className={cn(
                                            "block w-full cursor-pointer rounded-sm border-0 bg-transparent p-0 text-left",
                                            focusRing,
                                        )}
                                    >
                                        <HistoryRow
                                            title={longDate(
                                                measurement.measuredAt,
                                            )}
                                            meta={
                                                previous
                                                    ? t("since", {
                                                          change: withUnit(
                                                              value,
                                                              amount -
                                                                  previous.amount,
                                                              true,
                                                          ),
                                                          date: longDate(
                                                              previous
                                                                  .measurement
                                                                  .measuredAt,
                                                          ),
                                                      })
                                                    : t("first")
                                            }
                                            value={withUnit(value, amount)}
                                        />
                                        <span className="sr-only">
                                            {t("change")}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                </ul>
                {history.length > shown && (
                    <button
                        type="button"
                        onClick={() => setShown(shown + LIST_LENGTH)}
                        className={buttonClasses(
                            "ghost-light",
                            "self-start max-md:w-full",
                        )}
                    >
                        {t("older")}
                    </button>
                )}
            </Card>
        );
    };

    return (
        <div ref={blockRef} tabIndex={-1} className="outline-none">
            <p role="status" className="sr-only">
                {message}
            </p>
            {editing ? (
                <MeasurementForm
                    measurement={editing === "new" ? null : editing}
                    lastHeight={
                        measurements.find(({ height }) => height !== null)
                            ?.height ?? null
                    }
                    today={today}
                    onClose={() => setEditing(null)}
                    onDone={(what) => {
                        setMessage(t(what));
                        setEditing(null);
                    }}
                />
            ) : (
                list()
            )}
        </div>
    );
}

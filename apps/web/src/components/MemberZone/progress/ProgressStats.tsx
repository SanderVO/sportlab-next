import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import React from "react";

import type {
    MeasurementMetric,
    MeasurementOverview,
    MeasurementStat,
} from "@/memberZone/measurements";
import { PROGRESS_PATH } from "@/memberZone/paths";
import { cn } from "@/utilities/ui";
import { Card } from "../Page";
import { standaloneLinkClasses } from "../styles";
import { trendOf, ValueLine } from "./ValueLine";

const METRICS: Record<
    MeasurementMetric,
    { label: "weight" | "bodyFat" | "muscleMass"; unit: string }
> = {
    weight: { label: "weight", unit: "kg" },
    bodyFatPercentage: { label: "bodyFat", unit: "%" },
    muscleMass: { label: "muscleMass", unit: "kg" },
};

const tileClasses =
    "flex min-w-0 flex-col gap-1.5 rounded-card p-4 max-md:gap-1 max-md:px-2.5 max-md:py-3";
const gridClasses = "m-0 grid grid-cols-3 gap-3 max-md:gap-2";
// Long labels break inside a narrow tile instead of running out of it.
const labelClasses =
    "type-app-tag text-text-muted uppercase wrap-anywhere hyphens-auto";

function StatTile({ stat }: { stat: MeasurementStat }) {
    const t = useTranslations("progress");
    const format = useFormatter();
    const { label, unit } = METRICS[stat.metric];
    const { change } = stat;

    return (
        <div className={cn(tileClasses, "bg-surface-field")}>
            <dt className={labelClasses}>{t(label)}</dt>
            <dd className="m-0 flex flex-wrap items-baseline gap-x-1.5 max-md:gap-x-1">
                <span className="type-app-number text-text-strong">
                    {stat.value === null
                        ? "—"
                        : format.number(stat.value, {
                              maximumFractionDigits: 1,
                          })}
                </span>
                {stat.value !== null && (
                    <span className="type-button text-text-body max-md:type-caption">
                        {unit}
                    </span>
                )}
            </dd>
            {change && (
                <dd className="m-0 type-app-meta text-text-body">
                    {t("since", {
                        // A real minus sign, not a hyphen.
                        change: format
                            .number(change.amount, {
                                maximumFractionDigits: 1,
                                signDisplay: "exceptZero",
                            })
                            .replace("-", "−"),
                        unit,
                        date: format.dateTime(new Date(change.since), {
                            day: "numeric",
                            month: "short",
                        }),
                    })}
                </dd>
            )}
        </div>
    );
}

/** The weights as one line; the label says the trend in words. */
function WeightLine({ weights }: { weights: MeasurementOverview["weights"] }) {
    const t = useTranslations("progress");
    const format = useFormatter();
    const first = weights[0];
    const last = weights[weights.length - 1];
    const kilos = (weight: number) =>
        format.number(weight, { maximumFractionDigits: 1 });
    const longDate = (date: string) =>
        format.dateTime(new Date(date), { day: "numeric", month: "long" });

    return (
        <ValueLine
            caption={t("weightLine", { count: String(weights.length) })}
            label={t("weightTrend", {
                direction: trendOf(first.weight, last.weight),
                from: kilos(first.weight),
                fromDate: longDate(first.measuredAt),
                to: kilos(last.weight),
                toDate: longDate(last.measuredAt),
            })}
            points={weights.map(({ measuredAt, weight }) => ({
                measuredAt,
                value: weight,
            }))}
        />
    );
}

/** The empty state: dashed tiles and what will appear. `action` is under it on Voortgang. */
export function EmptyProgress({
    title,
    action,
}: {
    title: string;
    action?: React.ReactNode;
}) {
    const t = useTranslations("progress");

    return (
        <Card id="progress" title={title}>
            <p className="-mt-3 mb-0 type-app-meta text-text-muted">
                {t("emptySub")}
            </p>
            <div aria-hidden className={gridClasses}>
                {Object.values(METRICS).map(({ label }) => (
                    <div
                        key={label}
                        className={cn(
                            tileClasses,
                            "border border-dashed border-control-border",
                        )}
                    >
                        <span className={labelClasses}>{t(label)}</span>
                        <span className="type-app-number text-control-border">
                            —
                        </span>
                    </div>
                ))}
            </div>
            <p className="m-0 type-web-small text-text-body">
                {t("emptyText")}
            </p>
            {action}
        </Card>
    );
}

/**
 * ProgressStats: the latest measurements with their change and the weight line, or the empty
 * state. On Voortgang (`onProgressPage`) without the line and the link: Measurements, right under
 * it, has both.
 */
export function ProgressStats({
    overview,
    onProgressPage = false,
}: {
    overview: MeasurementOverview | null;
    onProgressPage?: boolean;
}) {
    const t = useTranslations("progress");
    const format = useFormatter();

    if (!overview) return <EmptyProgress title={t("title")} />;

    return (
        <Card
            id="progress"
            title={onProgressPage ? t("latest") : t("title")}
            aside={
                !onProgressPage && (
                    <Link
                        href={PROGRESS_PATH}
                        className={standaloneLinkClasses()}
                    >
                        {t("allMeasurements")}
                    </Link>
                )
            }
        >
            <p className="-mt-3 mb-0 type-app-meta text-text-muted">
                {t("lastMeasured", {
                    date: format.dateTime(new Date(overview.measuredAt), {
                        day: "numeric",
                        month: "long",
                    }),
                })}
            </p>
            <dl className={gridClasses}>
                {overview.stats.map((stat) => (
                    <StatTile key={stat.metric} stat={stat} />
                ))}
            </dl>
            {!onProgressPage && overview.weights.length > 1 && (
                <WeightLine weights={overview.weights} />
            )}
        </Card>
    );
}

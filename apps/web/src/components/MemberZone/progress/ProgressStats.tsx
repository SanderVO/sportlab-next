import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import type {
    MeasurementMetric,
    MeasurementOverview,
    MeasurementStat,
} from "@/memberZone/measurements";
import { cn } from "@/utilities/ui";
import { Card } from "../Page";
import { linkClasses } from "../styles";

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

const LINE_WIDTH = 400;
const LINE_HEIGHT = 96;
const LINE_MARGIN = { x: 8, top: 16, bottom: 14 };

/** The weights as one line, evenly spaced; the label says the trend in words. */
function WeightLine({ weights }: { weights: MeasurementOverview["weights"] }) {
    const t = useTranslations("progress");
    const format = useFormatter();
    const values = weights.map(({ weight }) => weight);
    const min = Math.min(...values);
    const range = Math.max(...values) - min;
    const step = (LINE_WIDTH - 2 * LINE_MARGIN.x) / (weights.length - 1);
    const room = LINE_HEIGHT - LINE_MARGIN.top - LINE_MARGIN.bottom;
    const points = values
        .map((value, index) => {
            const share = range === 0 ? 0.5 : (value - min) / range;

            return `${LINE_MARGIN.x + index * step},${LINE_MARGIN.top + (1 - share) * room}`;
        })
        .join(" ");
    const first = weights[0];
    const last = weights[weights.length - 1];
    const kilos = (weight: number) =>
        format.number(weight, { maximumFractionDigits: 1 });
    const longDate = (date: string) =>
        format.dateTime(new Date(date), { day: "numeric", month: "long" });

    return (
        <figure className="m-0 flex flex-col gap-2">
            <figcaption className="type-app-tag text-text-muted uppercase">
                {t("weightLine", { count: String(weights.length) })}
            </figcaption>
            <svg
                viewBox={`0 0 ${LINE_WIDTH} ${LINE_HEIGHT}`}
                preserveAspectRatio="none"
                role="img"
                aria-label={t("weightTrend", {
                    direction:
                        last.weight < first.weight
                            ? "down"
                            : last.weight > first.weight
                              ? "up"
                              : "same",
                    from: kilos(first.weight),
                    fromDate: longDate(first.measuredAt),
                    to: kilos(last.weight),
                    toDate: longDate(last.measuredAt),
                })}
                className="block h-24 w-full max-md:h-18"
            >
                <line
                    x1={0}
                    y1={LINE_HEIGHT - 0.5}
                    x2={LINE_WIDTH}
                    y2={LINE_HEIGHT - 0.5}
                    vectorEffect="non-scaling-stroke"
                    className="stroke-line stroke-1"
                />
                <polyline
                    points={points}
                    fill="none"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    className="stroke-text-strong stroke-2"
                />
            </svg>
            <div
                aria-hidden
                className="flex justify-between type-caption text-text-muted"
            >
                {weights.map(({ measuredAt }, index) => (
                    <span key={index}>
                        {format.dateTime(new Date(measuredAt), {
                            day: "numeric",
                            month: "short",
                        })}
                    </span>
                ))}
            </div>
        </figure>
    );
}

/** ProgressStats: the latest measurements with their change and the weight line, or the empty state. */
export function ProgressStats({
    overview,
}: {
    overview: MeasurementOverview | null;
}) {
    const t = useTranslations("progress");
    const format = useFormatter();

    if (!overview) {
        return (
            <Card id="progress" title={t("title")}>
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
            </Card>
        );
    }

    return (
        <Card
            id="progress"
            title={t("title")}
            aside={
                <Link
                    href="/dashboard/voortgang"
                    className={linkClasses("type-button")}
                >
                    {t("allMeasurements")}
                </Link>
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
            {overview.weights.length > 1 && (
                <WeightLine weights={overview.weights} />
            )}
        </Card>
    );
}

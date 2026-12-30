import { useFormatter } from "next-intl";

type Point = { measuredAt: string; value: number };

export const trendOf = (from: number, to: number): "down" | "up" | "same" =>
    to < from ? "down" : to > from ? "up" : "same";

const LINE_WIDTH = 400;
const LINE_HEIGHT = 96;
const LINE_MARGIN = { x: 8, top: 16, bottom: 14 };

/**
 * One value over time as a plain line (`.app-spark`), oldest first, at least two points. The
 * points are evenly spaced with a date under each, or `byDate` with only the first and last date.
 */
export function ValueLine({
    caption,
    label,
    points,
    byDate = false,
}: {
    caption: string;
    /** The trend in words, for screen readers. */
    label: string;
    points: Point[];
    byDate?: boolean;
}) {
    const format = useFormatter();
    const values = points.map(({ value }) => value);
    const times = points.map(({ measuredAt }) => Date.parse(measuredAt));
    const min = Math.min(...values);
    const range = Math.max(...values) - min;
    const duration = times[times.length - 1] - times[0];
    const width = LINE_WIDTH - 2 * LINE_MARGIN.x;
    const height = LINE_HEIGHT - LINE_MARGIN.top - LINE_MARGIN.bottom;
    const line = points
        .map(({ value }, index) => {
            const along =
                byDate && duration > 0
                    ? (times[index] - times[0]) / duration
                    : index / (points.length - 1);
            const up = range === 0 ? 0.5 : (value - min) / range;

            return `${LINE_MARGIN.x + along * width},${LINE_MARGIN.top + (1 - up) * height}`;
        })
        .join(" ");
    const dates = byDate ? [points[0], points[points.length - 1]] : points;

    return (
        <figure className="m-0 flex flex-col gap-2">
            <figcaption className="type-app-tag text-text-muted uppercase">
                {caption}
            </figcaption>
            <svg
                viewBox={`0 0 ${LINE_WIDTH} ${LINE_HEIGHT}`}
                preserveAspectRatio="none"
                role="img"
                aria-label={label}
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
                    points={line}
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
                {dates.map(({ measuredAt }, index) => (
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

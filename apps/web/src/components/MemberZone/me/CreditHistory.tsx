import { useFormatter, useTranslations } from "next-intl";

import { getWeek } from "@/memberZone/calendar";
import type {
    CreditAdjustmentRow,
    CreditHistoryPeriod,
} from "@/memberZone/creditHistory";
import { dayMonth, gymYear } from "@/memberZone/dayMonth";
import { partsInTimeZone } from "@/utilities/creditPeriod";
import { EmptyState } from "../EmptyState";
import { HistoryRow } from "../HistoryRow";
import { OlderLink } from "../OlderLink";
import { Card } from "../Page";
import { ShortList } from "../ShortList";

/** How many lines a period shows before "Toon alle". */
const ROWS_SHOWN = 5;

function Period({ period }: { period: CreditHistoryPeriod }) {
    const t = useTranslations("creditHistory");
    const format = useFormatter();
    const { creditType, start, isCurrent, used, plan } = period;
    const total = Math.max(0, period.total);

    const periodName = (): string => {
        const year = gymYear();

        if (creditType === "group") {
            return format.dateTime(start, {
                month: "long",
                year:
                    partsInTimeZone(start).year === year
                        ? undefined
                        : "numeric",
            });
        }

        // "2026-W45": the week's own year, which can differ from the year of its Monday.
        const [weekYear, week] = getWeek(start).key.split("-W").map(Number);

        return weekYear === year
            ? t("week", { week: String(week) })
            : t("weekOfYear", { week: String(week), year: String(weekYear) });
    };

    // A real minus sign, not a hyphen.
    const signed = (amount: number): string =>
        format.number(amount, { signDisplay: "always" }).replace("-", "−");

    const adjustmentTitle = ({ amount, addedBy }: CreditAdjustmentRow) => {
        const count = Math.abs(amount);

        if (amount > 0) {
            return addedBy
                ? t("extraFrom", { count, name: addedBy })
                : t("extra", { count });
        }

        return addedBy
            ? t("fewerFrom", { count, name: addedBy })
            : t("fewer", { count });
    };

    const title = t(creditType === "group" ? "groupPeriod" : "ptPeriod", {
        period: periodName(),
    });
    const rows = [
        ...period.lessons.map((lesson) => (
            <li key={`lesson-${lesson.id}`} className="border-t border-line">
                <HistoryRow
                    title={lesson.title}
                    meta={t(lesson.outcome, {
                        date: format.dateTime(new Date(lesson.startDate), {
                            weekday: "short",
                            ...dayMonth(new Date(lesson.startDate)),
                        }),
                    })}
                    value={signed(-1)}
                />
            </li>
        )),
        ...period.adjustments.map((adjustment) => (
            <li
                key={`adjustment-${adjustment.id}`}
                className="border-t border-line"
            >
                <HistoryRow
                    title={adjustmentTitle(adjustment)}
                    meta={adjustment.reason}
                    value={signed(adjustment.amount)}
                />
            </li>
        )),
        ...(plan
            ? [
                  <li key="plan" className="border-t border-line">
                      <HistoryRow
                          title={t("fromSubscription")}
                          meta={plan.name}
                          value={signed(plan.credits)}
                      />
                  </li>,
              ]
            : []),
    ];

    return (
        <div className="flex flex-col">
            <div className="flex items-baseline justify-between gap-3 pt-3.5 pb-space-8">
                <h3 className="m-0 type-eyebrow text-text-eyebrow uppercase">
                    {title}
                </h3>
                <p className="m-0 flex-none type-caption text-text-muted">
                    {isCurrent
                        ? t("left", {
                              left: String(Math.max(0, period.total - used)),
                              total: String(total),
                          })
                        : t("used", {
                              used: String(used),
                              total: String(total),
                          })}
                </p>
            </div>
            <ShortList
                limit={ROWS_SHOWN}
                moreLabel={t("showAll", { count: String(rows.length) })}
                moreAriaLabel={t("showAllOf", {
                    count: String(rows.length),
                    period: title,
                })}
            >
                {rows}
            </ShortList>
        </div>
    );
}

/** CreditHistory: where the credits came from and what they were used for, per period. */
export function CreditHistory({
    periods,
    nextPage,
}: {
    periods: CreditHistoryPeriod[];
    /** The next `?periodes=` page, or null when there are no earlier periods. */
    nextPage: number | null;
}) {
    const t = useTranslations("creditHistory");

    return (
        <Card id="credits" title={t("title")}>
            {periods.length === 0 ? (
                <EmptyState title={t("emptyTitle")}>
                    {t("emptyText")}
                </EmptyState>
            ) : (
                periods.map((period) => (
                    <Period key={period.key} period={period} />
                ))
            )}
            {nextPage !== null && (
                <div>
                    <OlderLink param="periodes" nextPage={nextPage}>
                        {t("earlier")}
                    </OlderLink>
                </div>
            )}
        </Card>
    );
}

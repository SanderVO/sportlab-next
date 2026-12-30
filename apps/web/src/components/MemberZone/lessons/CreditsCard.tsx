import { CirclePlus } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import type { CreditOverview } from "@/memberZone/creditOverview";
import type {
    CreditAdjustmentDetail,
    CreditBalance,
} from "@/utilities/credits";
import { creditRefusal } from "@/utilities/bookingRules";
import { cn } from "@/utilities/ui";
import { SegmentBar } from "../SegmentBar";
import { linkClasses } from "../styles";

/** What the card shows of one credit type. */
type CreditState = "normal" | "out" | "notIncluded" | "hidden";

type AdjustmentLine = { key: string; text: string };

/**
 * The state of one type, by the same rule that allows or refuses a booking. An inactive
 * subscription hides the type: the "not active" notice takes its place.
 */
const stateOf = (balance: CreditBalance): CreditState => {
    switch (creditRefusal(balance)) {
        case null:
            return "normal";
        case "notInSubscription":
            return "notIncluded";
        case "subscriptionInactive":
            return "hidden";
        case "noCredits":
            return "out";
    }
};

function AdjustmentLine({
    text,
    className,
}: {
    text: string;
    className?: string;
}) {
    return (
        <p
            className={cn(
                "m-0 flex items-center gap-1.5 type-app-meta text-text-body",
                className,
            )}
        >
            <CirclePlus
                size={14}
                strokeWidth={1.75}
                aria-hidden
                className="flex-none"
            />
            <span className="min-w-0">{text}</span>
        </p>
    );
}

function OutBox({ title, body }: { title: string; body: string }) {
    return (
        <div
            data-theme="light"
            className="flex flex-col gap-0.5 rounded-chip bg-sand px-3.5 py-3"
        >
            <p className="m-0 type-button text-ink">{title}</p>
            <p className="m-0 type-app-meta text-text-body">{body}</p>
        </div>
    );
}

/** Credits: what is left this month and this week. */
export function CreditsCard({ overview }: { overview: CreditOverview }) {
    const t = useTranslations("lessons");
    const format = useFormatter();

    const adjustmentLines = (
        details: CreditAdjustmentDetail[],
    ): AdjustmentLine[] => {
        const grouped = new Map<
            string,
            { amount: number; name: string | null }
        >();

        for (const detail of details) {
            const name = detail.addedBy?.trim() || null;
            const sign = Math.sign(detail.amount);
            const key = `${sign}:${name ?? ""}`;
            const current = grouped.get(key);

            if (current) current.amount += detail.amount;
            else grouped.set(key, { amount: detail.amount, name });
        }

        return [...grouped.entries()].flatMap(([key, { amount, name }]) => {
            if (amount === 0) return [];

            const count = Math.abs(amount);
            const text =
                amount > 0
                    ? name
                        ? t("credits.extraFrom", { count, name })
                        : t("credits.extra", { count })
                    : name
                      ? t("credits.fewerFrom", { count, name })
                      : t("credits.fewer", { count });

            return [{ key, text }];
        });
    };

    const entries = [
        { type: "group" as const, balance: overview.group },
        { type: "pt" as const, balance: overview.pt },
    ].map((entry) => ({
        ...entry,
        state: stateOf(entry.balance),
        lines: adjustmentLines(entry.balance.adjustmentDetails),
    }));
    const visible = entries.filter((entry) => entry.state !== "hidden");
    const phoneLines = visible
        .filter((entry) => entry.state === "normal" || entry.state === "out")
        .flatMap((entry) =>
            entry.lines.map((line) => ({
                key: `${entry.type}:${line.key}`,
                text: line.text,
            })),
        );
    const inactive =
        entries.find((entry) => entry.balance.access === "inactive")?.balance ??
        null;

    const dateOf = (balance: CreditBalance) =>
        new Date(balance.period.end.getTime() + 1);

    const longDate = (balance: CreditBalance) => {
        const date = dateOf(balance);

        return balance.creditType === "group"
            ? format.dateTime(date, { day: "numeric", month: "long" })
            : format.dateTime(date, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
              });
    };

    const shortDate = (balance: CreditBalance) => {
        const date = dateOf(balance);

        return balance.creditType === "group"
            ? format.dateTime(date, { day: "numeric", month: "long" })
            : format.dateTime(date, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
              });
    };

    const inactiveBody = (status: string | null) => {
        switch (status) {
            case "past_due":
            case "unpaid":
                return t("credits.inactivePayment");
            case "paused":
                return t("credits.inactivePaused");
            case "incomplete":
            case "incomplete_expired":
                return t("credits.inactiveIncomplete");
            default:
                return t("credits.inactiveEnded");
        }
    };

    return (
        <section
            aria-label={t("credits.title")}
            className="flex min-w-0 flex-col gap-space-16 rounded-card border border-line bg-surface-raised p-space-24 max-md:gap-3.5 max-md:p-space-16"
        >
            <h2 className="m-0 type-eyebrow text-text-eyebrow uppercase">
                {t("credits.title")}
            </h2>

            {visible.length > 0 && (
                <div
                    className={cn(
                        "flex flex-col gap-space-16 max-md:grid max-md:gap-space-16",
                        visible.length > 1
                            ? "max-md:grid-cols-2"
                            : "max-md:grid-cols-1",
                    )}
                >
                    {visible.map(({ balance, state, lines }, index) => {
                        const total = Math.max(
                            0,
                            balance.planCredits + balance.adjustments,
                        );
                        const left = Math.max(0, balance.left);
                        const showNumbers =
                            state === "normal" || state === "out";
                        const title =
                            balance.creditType === "group"
                                ? t("credits.group")
                                : t("credits.pt");
                        const period =
                            balance.creditType === "group"
                                ? format.dateTime(balance.period.start, {
                                      month: "long",
                                  })
                                : t("credits.thisWeek");
                        const barLabel =
                            balance.creditType === "group"
                                ? t("credits.groupBar", {
                                      used: String(balance.used),
                                      total: String(total),
                                      left: String(left),
                                  })
                                : t("credits.ptBar", {
                                      used: String(balance.used),
                                      total: String(total),
                                      left: String(left),
                                  });
                        const plannedPart =
                            balance.planned > 0
                                ? t("credits.planned", {
                                      count: String(balance.planned),
                                  })
                                : null;
                        // Only an active plan is topped up again.
                        const refills =
                            balance.access === "active" &&
                            balance.planCredits > 0;
                        const longLine = [
                            plannedPart,
                            refills
                                ? t("credits.refilled", {
                                      date: longDate(balance),
                                  })
                                : null,
                        ]
                            .filter((part): part is string => Boolean(part))
                            .join(" · ");
                        const shortLine = refills
                            ? t("credits.refilledShort", {
                                  date: shortDate(balance),
                              })
                            : null;

                        return (
                            <div
                                key={balance.creditType}
                                className={cn(
                                    "flex min-w-0 flex-col gap-2.5",
                                    index > 0 &&
                                        "border-t border-line pt-space-16 max-md:border-t-0 max-md:pt-0",
                                )}
                            >
                                <div className="flex items-end justify-between gap-3 max-md:flex-col max-md:items-start max-md:gap-2">
                                    <div className="min-w-0">
                                        <h3 className="m-0 type-app-row-title text-text-strong">
                                            {title}
                                        </h3>
                                        <p
                                            className={cn(
                                                "m-0 type-app-meta text-text-muted",
                                                balance.creditType ===
                                                    "group" && "capitalize",
                                            )}
                                        >
                                            {period}
                                        </p>
                                    </div>
                                    {showNumbers && (
                                        <p className="m-0 flex flex-none items-end gap-1.5">
                                            <span className="type-app-credit-number text-text-strong">
                                                {left}
                                            </span>
                                            <span className="pb-px type-button text-text-strong">
                                                {t("credits.left", {
                                                    total: String(total),
                                                })}
                                            </span>
                                        </p>
                                    )}
                                </div>

                                {state === "notIncluded" ? (
                                    <div className="flex flex-col gap-1">
                                        <p className="m-0 type-app-meta text-text-body">
                                            {t("credits.notIncluded")}
                                        </p>
                                        <p className="m-0 type-app-meta text-text-muted max-md:hidden">
                                            {t("credits.askCoach")}
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {total > 0 && (
                                            <SegmentBar
                                                total={total}
                                                filled={Math.min(
                                                    balance.used,
                                                    total,
                                                )}
                                                label={barLabel}
                                                className={cn(
                                                    "overflow-hidden",
                                                    total > 12 &&
                                                        "gap-px max-md:gap-px",
                                                )}
                                            />
                                        )}
                                        {longLine && (
                                            <p className="m-0 type-app-meta text-text-body first-letter:uppercase max-md:hidden">
                                                {longLine}
                                            </p>
                                        )}
                                        {shortLine && (
                                            <p className="m-0 type-app-meta text-text-body md:hidden">
                                                {shortLine}
                                            </p>
                                        )}
                                        {lines.map((line) => (
                                            <AdjustmentLine
                                                key={line.key}
                                                text={line.text}
                                                className="max-md:hidden"
                                            />
                                        ))}
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {phoneLines.length > 0 && (
                <div className="flex flex-col gap-1 md:hidden">
                    {phoneLines.map((line) => (
                        <AdjustmentLine key={line.key} text={line.text} />
                    ))}
                </div>
            )}

            {inactive && (
                <div className="flex flex-col gap-2">
                    <OutBox
                        title={t("credits.inactiveTitle")}
                        body={inactiveBody(inactive.subscriptionStatus)}
                    />
                    <Link
                        href="/dashboard/ik"
                        className={linkClasses(
                            "inline-flex min-h-11 items-center self-start type-button max-md:hidden",
                        )}
                    >
                        {t("credits.viewSubscription")}
                    </Link>
                </div>
            )}

            {entries
                .filter((entry) => entry.state === "out")
                .map(({ balance }) => {
                    const title =
                        balance.creditType === "group"
                            ? t("credits.groupOut", {
                                  month: format.dateTime(balance.period.start, {
                                      month: "long",
                                  }),
                              })
                            : t("credits.ptOut");

                    return (
                        <OutBox
                            key={balance.creditType}
                            title={title}
                            body={t("credits.outText", {
                                date: longDate(balance),
                            })}
                        />
                    );
                })}

            <div className="flex flex-col gap-2.5 border-t border-line pt-3.5">
                <p className="m-0 type-app-meta text-text-muted max-md:hidden">
                    {t("credits.footer")}
                </p>
                <p className="m-0 type-app-meta text-text-muted md:hidden">
                    {t("credits.footerShort")}
                </p>
                {!inactive && (
                    <Link
                        href="/dashboard/ik"
                        className={linkClasses(
                            "inline-flex min-h-11 items-center self-start type-button max-md:hidden",
                        )}
                    >
                        {t("credits.viewAll")}
                    </Link>
                )}
            </div>
        </section>
    );
}

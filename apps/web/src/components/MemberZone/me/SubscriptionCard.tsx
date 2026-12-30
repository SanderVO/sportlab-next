import { useFormatter, useTranslations } from "next-intl";

import { dayMonth } from "@/memberZone/dayMonth";
import { inactiveTextKey } from "@/memberZone/inactiveText";
import type { Subscription } from "@/payload-types";
import { givesCredits } from "@/utilities/credits";
import { FactList } from "../FactList";
import { InlineNotice } from "../InlineNotice";
import { Card } from "../Page";
import { StatusTag } from "../StatusTag";

/** SubscriptionCard: what the member has, what it costs and whether it is active. */
export function SubscriptionCard({
    subscription,
    now,
}: {
    /** The one Credits uses, or null without a subscription. */
    subscription: Subscription | null;
    now: Date;
}) {
    const t = useTranslations("subscription");
    const lessons = useTranslations("lessons");
    const format = useFormatter();

    if (!subscription) {
        return (
            <Card
                id="subscription"
                eyebrow={t("eyebrow")}
                title={t("noneTitle")}
            >
                <p className="m-0 type-web-small text-text-body">
                    {t("noneText")}
                </p>
            </Card>
        );
    }

    const {
        status,
        currentPeriodEnd,
        trialEndsAt,
        startedAt,
        cancelAtPeriodEnd,
    } = subscription;
    const plan =
        typeof subscription.plan === "object" ? subscription.plan : null;
    const isActive = givesCredits(status);
    const isTrial = status === "trialing";
    const date = (value: string | null | undefined) =>
        value
            ? format.dateTime(new Date(value), dayMonth(new Date(value)))
            : null;
    const credits = (key: "groupValue" | "ptValue", count = 0) =>
        count > 0 ? t(key, { count: String(count) }) : null;

    /** When it stops, when the trial is over, or the next payment: one of the three. */
    const nextDate = () => {
        if (!isActive) return [];
        if (cancelAtPeriodEnd) {
            return [{ term: t("endsOn"), value: date(currentPeriodEnd) }];
        }
        if (isTrial) {
            return [
                {
                    term: t("trialEnds"),
                    value: date(trialEndsAt ?? currentPeriodEnd),
                },
            ];
        }

        // A date that has passed isn't the next payment: Stripe's update isn't in yet.
        return currentPeriodEnd && new Date(currentPeriodEnd) >= now
            ? [{ term: t("nextPayment"), value: date(currentPeriodEnd) }]
            : [];
    };

    return (
        <Card
            id="subscription"
            eyebrow={t("eyebrow")}
            title={plan?.name ?? "—"}
            aside={
                <StatusTag variant={isActive ? "ink" : "line"}>
                    {isActive
                        ? t(isTrial ? "trialing" : "active")
                        : t("notActive")}
                </StatusTag>
            }
        >
            {!isActive && (
                <InlineNotice
                    title={lessons("credits.inactiveTitle")}
                    body={lessons(inactiveTextKey(status))}
                />
            )}
            <Price price={subscription.price} />
            <FactList
                items={[
                    {
                        term: t("group"),
                        value: credits(
                            "groupValue",
                            plan?.groupCreditsPerMonth,
                        ),
                    },
                    {
                        term: t("pt"),
                        value: credits("ptValue", plan?.ptCreditsPerWeek),
                    },
                    ...nextDate(),
                    {
                        term: t("memberSince"),
                        value:
                            isActive && startedAt
                                ? format.dateTime(new Date(startedAt), {
                                      month: "long",
                                      year: "numeric",
                                  })
                                : null,
                    },
                ]}
            />
            <p className="m-0 type-app-meta text-text-muted">{t("askCoach")}</p>
        </Card>
    );
}

/** "€ 89 per maand", with cents only when they aren't zero. Nothing when the price isn't known. */
function Price({ price }: { price: Subscription["price"] }) {
    const t = useTranslations("subscription");
    const format = useFormatter();

    // The currency is a free text field in the CMS, and Intl throws on anything but a code.
    if (
        !price ||
        typeof price !== "object" ||
        !/^[a-z]{3}$/i.test(price.currency)
    ) {
        return null;
    }

    return (
        <p className="m-0 flex flex-wrap items-baseline gap-2">
            <span className="type-app-number text-text-strong">
                {format.number(price.amountCents / 100, {
                    style: "currency",
                    currency: price.currency.toUpperCase(),
                    minimumFractionDigits: price.amountCents % 100 ? 2 : 0,
                    maximumFractionDigits: 2,
                })}
            </span>
            <span className="type-button text-text-body">
                {t("perInterval", { interval: price.interval })}
            </span>
        </p>
    );
}

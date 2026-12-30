/** Where one member's credits came from and what they were used for, server only. */
import {
    outcomeOf,
    type PastEnrollmentOutcome,
} from "@/memberZone/enrollments";
import type { LessonDoc, MemberZoneContext } from "@/memberZone/lessons";
import type { Subscription, User } from "@/payload-types";
import { isPast } from "@/utilities/bookingRules";
import {
    creditTypeForLessonType,
    getCreditPeriod,
    type CreditPeriod,
    type CreditType,
} from "@/utilities/creditPeriod";
import {
    CREDIT_USING_STATUSES,
    givesCredits,
    isCreditUsed,
    pickSubscription,
    planCreditsFor,
} from "@/utilities/credits";
import { relationshipID } from "@/utilities/relationshipID";
import { cache } from "react";
import { getMySubscriptions } from "./subscription";

export type CreditLessonRow = {
    id: number;
    title: string;
    startDate: string;
    outcome: "enrolled" | Exclude<PastEnrollmentOutcome, "cancelled">;
};

export type CreditAdjustmentRow = {
    id: number;
    amount: number;
    /** First name of who made a manual one. */
    addedBy: string | null;
    reason: string | null;
};

/** One month of group credits or one week of PT credits. The rows add up to `total - used`. */
export type CreditHistoryPeriod = {
    key: string;
    creditType: CreditType;
    start: Date;
    isCurrent: boolean;
    total: number;
    used: number;
    lessons: CreditLessonRow[];
    adjustments: CreditAdjustmentRow[];
    plan: { name: string; credits: number } | null;
};

/** How many earlier periods "Toon eerdere periodes" adds. */
const EARLIER_PERIODS = 5;

const CREDIT_TYPES: CreditType[] = ["group", "pt"];

const periodKey = (creditType: CreditType, { start }: CreditPeriod): string =>
    `${creditType}:${start.toISOString()}`;

/** When a subscription that gives no credits any more stopped, or null when that isn't known. */
const endOf = ({
    status,
    cancelAtPeriodEnd,
    canceledAt,
    currentPeriodEnd,
}: Subscription): string | null => {
    if (status !== "canceled") return null;

    return (
        (cancelAtPeriodEnd ? currentPeriodEnd : canceledAt) ??
        currentPeriodEnd ??
        null
    );
};

/**
 * The subscription that gave the credits of an earlier period. Payload keeps no history of plans,
 * so this goes by the dates of the subscriptions and their plan now.
 */
const subscriptionDuring = (
    subscriptions: Subscription[],
    { start, end }: CreditPeriod,
): Subscription | null =>
    subscriptions.find((subscription) => {
        const { status, startedAt, createdAt } = subscription;

        if (status === "incomplete" || status === "incomplete_expired") {
            return false;
        }

        const ended = endOf(subscription);

        return (
            new Date(startedAt ?? createdAt) <= end &&
            (givesCredits(status) || !ended || new Date(ended) >= start)
        );
    }) ?? null;

type Bucket = {
    creditType: CreditType;
    period: CreditPeriod;
    lessons: CreditLessonRow[];
    adjustments: CreditAdjustmentRow[];
};

/**
 * The current month and week, then the earlier periods in which a credit was used or adjusted,
 * newest first: `page` 1 has none of those, each next page adds a few. Counts by the same rules
 * as `getCreditBalance`.
 */
export const getCreditHistory = cache(
    async (
        context: MemberZoneContext,
        user: User,
        page: number,
    ): Promise<{ periods: CreditHistoryPeriod[]; hasEarlier: boolean }> => {
        const { payload, req } = context;
        const now = new Date();
        const [subscriptions, enrollments, adjustments] = await Promise.all([
            getMySubscriptions(context, user),
            payload.find({
                collection: "lesson-enrollments",
                where: {
                    and: [
                        { user: { equals: user.id } },
                        { status: { in: CREDIT_USING_STATUSES } },
                    ],
                },
                select: {
                    lesson: true,
                    status: true,
                    attendance: true,
                    cancelledAt: true,
                },
                depth: 0,
                pagination: false,
                overrideAccess: true,
                req,
            }),
            payload.find({
                collection: "credit-adjustments",
                where: { user: { equals: user.id } },
                select: {
                    creditType: true,
                    amount: true,
                    source: true,
                    reason: true,
                    addedBy: true,
                    periodStart: true,
                },
                populate: { users: { firstName: true } },
                sort: "-date",
                depth: 1,
                pagination: false,
                overrideAccess: true,
                req,
            }),
        ]);

        // A lesson the gym cancelled costs nobody a credit, and open gym never does.
        const lessonIds = enrollments.docs.flatMap(({ lesson }) => {
            const id = Number(relationshipID(lesson));

            return Number.isInteger(id) ? [id] : [];
        });
        const { docs: lessonDocs } =
            lessonIds.length > 0
                ? await payload.find({
                      collection: "lessons",
                      where: {
                          and: [
                              { id: { in: lessonIds } },
                              { type: { not_equals: "open_gym" } },
                              { status: { not_equals: "cancelled" } },
                          ],
                      },
                      select: {
                          title: true,
                          type: true,
                          status: true,
                          startDate: true,
                          endDate: true,
                      },
                      depth: 0,
                      pagination: false,
                      overrideAccess: true,
                      req,
                  })
                : { docs: [] };
        const lessons = new Map(
            (lessonDocs as unknown as LessonDoc[]).map((lesson) => [
                lesson.id,
                lesson,
            ]),
        );

        const buckets = new Map<string, Bucket>();
        const bucketFor = (
            creditType: CreditType,
            at: Date | string,
        ): Bucket => {
            const period = getCreditPeriod(creditType, at);
            const key = periodKey(creditType, period);
            const bucket = buckets.get(key) ?? {
                creditType,
                period,
                lessons: [],
                adjustments: [],
            };

            buckets.set(key, bucket);

            return bucket;
        };

        for (const enrollment of enrollments.docs) {
            const lesson = lessons.get(
                Number(relationshipID(enrollment.lesson)),
            );
            const creditType = lesson && creditTypeForLessonType(lesson.type);

            if (
                !creditType ||
                !isCreditUsed({
                    status: enrollment.status,
                    cancelledAt: enrollment.cancelledAt,
                    lessonStart: lesson.startDate,
                })
            ) {
                continue;
            }

            const isOver = isPast(lesson.endDate ?? lesson.startDate, now);
            const outcome =
                enrollment.status === "cancelled" || isOver
                    ? outcomeOf(enrollment, lesson)
                    : "enrolled";

            if (outcome === "cancelled") continue;

            bucketFor(creditType, lesson.startDate).lessons.push({
                id: enrollment.id,
                title: lesson.title ?? "",
                startDate: lesson.startDate,
                outcome,
            });
        }

        for (const adjustment of adjustments.docs) {
            const { id, amount, source, reason, addedBy } = adjustment;

            bucketFor(
                adjustment.creditType,
                adjustment.periodStart,
            ).adjustments.push({
                id,
                amount,
                addedBy:
                    source === "manual" &&
                    addedBy &&
                    typeof addedBy === "object"
                        ? addedBy.firstName?.trim() || null
                        : null,
                reason: reason?.trim() || null,
            });
        }

        const current = CREDIT_TYPES.map((creditType) =>
            bucketFor(creditType, now),
        );
        const earlier = [...buckets.values()]
            .filter(({ period }) => period.end < now)
            .sort((a, b) => b.period.end.getTime() - a.period.end.getTime());
        const earlierShown = (page - 1) * EARLIER_PERIODS;

        const toPeriod = (
            { creditType, period, lessons: rows, adjustments: extra }: Bucket,
            isCurrent: boolean,
        ): CreditHistoryPeriod => {
            const plan = (
                isCurrent
                    ? pickSubscription(subscriptions).giving
                    : subscriptionDuring(subscriptions, period)
            )?.plan;
            const credits = planCreditsFor(plan, creditType);

            return {
                key: periodKey(creditType, period),
                creditType,
                start: period.start,
                isCurrent,
                total:
                    credits +
                    extra.reduce((sum, { amount }) => sum + amount, 0),
                used: rows.length,
                lessons: rows.sort((a, b) =>
                    b.startDate.localeCompare(a.startDate),
                ),
                adjustments: extra,
                plan:
                    credits > 0 && plan && typeof plan === "object"
                        ? { name: plan.name, credits }
                        : null,
            };
        };

        return {
            periods: [
                ...current.map((bucket) => toPeriod(bucket, true)),
                ...earlier
                    .slice(0, earlierShown)
                    .map((bucket) => toPeriod(bucket, false)),
            ].filter(
                (period) =>
                    period.plan !== null ||
                    period.lessons.length > 0 ||
                    period.adjustments.length > 0,
            ),
            hasEarlier: earlier.length > earlierShown,
        };
    },
);

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import { AccountSettings } from "@/components/MemberZone/me/AccountSettings";
import { CreditHistory } from "@/components/MemberZone/me/CreditHistory";
import { SubscriptionCard } from "@/components/MemberZone/me/SubscriptionCard";
import { PageHeading } from "@/components/MemberZone/Page";
import { getCreditHistory } from "@/memberZone/creditHistory";
import { getMemberZoneContext } from "@/memberZone/lessons";
import { pageOf } from "@/memberZone/pageParam";
import { getMySubscriptions } from "@/memberZone/subscription";
import { pickSubscription } from "@/utilities/credits";
import { getMeUser } from "@/utilities/getMeUser";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("me") };
}

export default async function IkPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const page = pageOf((await searchParams).periodes);
    const context = await getMemberZoneContext();
    const roles = rolesOf(user);
    // Coaches and admins book without credits.
    const isStaff =
        roles.includes(RolesEnum.COACH) || roles.includes(RolesEnum.ADMIN);
    const [t, subscriptions, history] = await Promise.all([
        getTranslations(),
        getMySubscriptions(context, user),
        isStaff ? null : getCreditHistory(context, user, page),
    ]);
    const { subscription } = pickSubscription(subscriptions);
    const showsSubscription = subscription !== null || !isStaff;

    return (
        <>
            <PageHeading title={t("nav.me")} />
            <div className="grid grid-cols-1 items-start gap-space-24 lg:grid-cols-2">
                {showsSubscription && (
                    <div className="flex min-w-0 flex-col gap-space-24">
                        <SubscriptionCard
                            subscription={subscription}
                            now={new Date()}
                        />
                        {history && (
                            <CreditHistory
                                periods={history.periods}
                                nextPage={history.hasEarlier ? page + 1 : null}
                            />
                        )}
                    </div>
                )}
                <div className="flex min-w-0 flex-col gap-space-24">
                    <AccountSettings user={user} />
                </div>
            </div>
        </>
    );
}

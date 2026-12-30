import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import type { MemberZoneContext } from "@/memberZone/lessons";
import type { User } from "@/payload-types";
import { getCreditBalance, type CreditBalance } from "@/utilities/credits";
import { cache } from "react";

/** The member's balances right now: group credits of this month, PT credits of this week. */
export type CreditOverview = {
    group: CreditBalance;
    pt: CreditBalance;
};

/** Server only. Null for coaches and admins: they book without credits. */
export const getCreditOverview = cache(
    async (
        context: MemberZoneContext,
        user: User,
    ): Promise<CreditOverview | null> => {
        const roles = rolesOf(user);

        if (
            roles.includes(RolesEnum.ADMIN) ||
            roles.includes(RolesEnum.COACH)
        ) {
            return null;
        }

        const at = new Date();
        const [group, pt] = await Promise.all([
            getCreditBalance(context, {
                userId: user.id,
                creditType: "group",
                at,
            }),
            getCreditBalance(context, {
                userId: user.id,
                creditType: "pt",
                at,
            }),
        ]);

        return { group, pt };
    },
);

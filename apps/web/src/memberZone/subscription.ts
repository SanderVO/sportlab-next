/** The member's subscriptions, server only. Never read them for anyone else. */
import type { MemberZoneContext } from "@/memberZone/lessons";
import type { Subscription, User } from "@/payload-types";
import { findSubscriptions } from "@/utilities/credits";
import { cache } from "react";

/** Newest first, read once per request: the card and the credit history both need them. */
export const getMySubscriptions = cache(
    async (context: MemberZoneContext, user: User): Promise<Subscription[]> =>
        findSubscriptions(context, user.id),
);

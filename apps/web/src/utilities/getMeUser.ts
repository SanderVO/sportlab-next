import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import type { User } from "../payload-types";
import { getClientSideURL } from "./getURL";

/** The signed-in user. Cached per request: the layout, the page and the language all need it. */
const fetchMeUser = cache(async () => {
    const token = (await cookies()).get("payload-token")?.value;
    const res = await fetch(`${getClientSideURL()}/api/users/me`, {
        headers: { Authorization: `JWT ${token}` },
    });
    const { user }: { user: User } = await res.json();

    return { token, user, ok: res.ok };
});

export const getMeUser = async (args?: {
    nullUserRedirect?: string;
    validUserRedirect?: string;
}): Promise<{
    token: string;
    user: User;
}> => {
    const { nullUserRedirect, validUserRedirect } = args || {};
    const { token, user, ok } = await fetchMeUser();

    if (validUserRedirect && ok && user) {
        redirect(validUserRedirect);
    }

    if (nullUserRedirect && (!ok || !user)) {
        redirect(nullUserRedirect);
    }

    // Token will exist here because if it doesn't the user will be redirected
    return {
        token: token!,
        user,
    };
};

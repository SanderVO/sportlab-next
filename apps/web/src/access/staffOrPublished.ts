import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import type { Access } from "payload";

/**
 * Staff read every event (including drafts); everyone else only sees published
 * documents. Members sign in to the same users collection, so "authenticated" must
 * not mean "may read unpublished events".
 */
export const staffOrPublished: Access = ({ req: { user } }) => {
    const roles = rolesOf(user);

    if (
        roles.includes(RolesEnum.ADMIN) ||
        roles.includes(RolesEnum.EDITOR) ||
        roles.includes(RolesEnum.COACH)
    ) {
        return true;
    }

    return {
        _status: {
            equals: "published",
        },
    };
};

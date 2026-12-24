import { rolesOf } from "@/access/rolesOf";
import { RolesEnum } from "@/collections/Users/roles";
import type { PayloadMcpApiKey, User } from "@/payload-types";
import type { Access, Payload, PayloadRequest } from "payload";

type UserHasAdminAccessArgs = {
    payload: Payload;
    /**
     * Pass it inside an operation: the lookup then uses the operation's database connection. Waiting
     * for a second one while holding the first can lock up the connection pool.
     */
    req?: PayloadRequest;
    user: null | PayloadMcpApiKey | User;
};

export const userHasAdminAccess = async ({
    payload,
    req,
    user,
}: UserHasAdminAccessArgs): Promise<boolean> => {
    if (!user?.id) {
        return false;
    }

    // An MCP API key document has its own id space; never look its id up as a user.
    if ("collection" in user && user.collection === "payload-mcp-api-keys") {
        return false;
    }

    const jwtRoles = rolesOf(user);

    if (jwtRoles.includes(RolesEnum.ADMIN)) {
        return true;
    }

    const freshUser = (await payload.findByID({
        id: user.id,
        collection: "users",
        depth: 0,
        overrideAccess: true,
        req,
    })) as User | null;

    const roles = Array.isArray(freshUser?.roles) ? freshUser.roles : [];

    return roles.includes(RolesEnum.ADMIN);
};

export const isAdmin: Access = async ({ req }) => {
    return userHasAdminAccess({
        payload: req.payload,
        req,
        user: req.user ?? null,
    });
};

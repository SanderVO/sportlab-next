import {
    jwtSign,
    type CollectionAfterOperationHook,
    type CollectionAfterReadHook,
} from "payload";

import type { User } from "../../../payload-types";
import { RolesEnum } from "../roles";

const HOUR = 60 * 60;

/** 30 days: the collection's tokenExpiration, and how long members can stay signed in. */
export const MEMBER_SESSION_SECONDS = 30 * 24 * HOUR;

/** Staff can read other people's data, so their logins are shorter. The strictest role counts. */
const STAFF_SESSION_SECONDS: Array<[role: string, seconds: number]> = [
    // Admins can change every account.
    [RolesEnum.ADMIN, 2 * HOUR],
    // A working day, so coaches and editors log in once a day.
    [RolesEnum.EDITOR, 12 * HOUR],
    [RolesEnum.COACH, 12 * HOUR],
];

/** Undefined for members. */
const staffSessionSeconds = (user: unknown): number | undefined => {
    const roles = (user as Pick<User, "roles"> | null | undefined)?.roles;

    if (!Array.isArray(roles)) return undefined;

    return STAFF_SESSION_SECONDS.find(([role]) =>
        (roles as string[]).includes(role),
    )?.[1];
};

/** The claims of a token Payload just signed (no verification needed: it never left the server). */
const claimsOf = (token: string): Record<string, unknown> => {
    const {
        iat: _iat,
        exp: _exp,
        ...claims
    } = JSON.parse(
        Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as Record<string, unknown>;
    return claims;
};

/**
 * Payload signs every token with the collection's single tokenExpiration. For staff, sign it again
 * with their own limit on login, refresh and password reset, so their session ends whatever the
 * cookie says. The admin panel's refresh keeps active staff signed in, one period at a time.
 */
export const shortStaffSessions: CollectionAfterOperationHook = async ({
    operation,
    req,
    result,
}) => {
    if (
        operation !== "login" &&
        operation !== "refresh" &&
        operation !== "resetPassword"
    ) {
        return result;
    }

    const res = result as {
        exp?: number;
        token?: string;
        refreshedToken?: string;
        user?: unknown;
    };
    const tokenKey = operation === "refresh" ? "refreshedToken" : "token";
    const token = res[tokenKey];

    if (!token) return result;

    // `roles` is saved to the JWT, so the token's own claims are the fallback.
    const claims = claimsOf(token);
    const tokenExpiration =
        staffSessionSeconds(res.user ?? req.user) ??
        staffSessionSeconds(claims);

    if (!tokenExpiration) return result;

    const { exp, token: shortToken } = await jwtSign({
        fieldsToSign: claims,
        secret: req.payload.secret,
        tokenExpiration,
    });

    res[tokenKey] = shortToken;
    res.exp = exp;

    return result;
};

/**
 * The same limit on the session itself. A token keeps the lifetime it was signed with, so without
 * this a member who becomes staff would keep a 30-day login. Payload refuses a token when its
 * session isn't on the user it loads for the request.
 */
export const hideExpiredStaffSessions: CollectionAfterReadHook<User> = ({
    doc,
}) => {
    const limit = staffSessionSeconds(doc);

    if (!limit || !doc.sessions?.length) return doc;

    // Payload moves expiresAt to a full tokenExpiration from now on every login and refresh.
    const earliest = Date.now() + (MEMBER_SESSION_SECONDS - limit) * 1000;

    return {
        ...doc,
        sessions: doc.sessions.filter(
            ({ expiresAt }) => new Date(expiresAt).getTime() > earliest,
        ),
    };
};

import { jwtSign, type CollectionAfterOperationHook } from "payload";

import type { User } from "../../../payload-types";
import { RolesEnum } from "../roles";

/** Roles whose logins stay short: they can read and change every account. */
const SHORT_SESSION_ROLES: string[] = [RolesEnum.ADMIN];

/** 2 hours, Payload's default. Everyone else gets the collection's tokenExpiration (30 days). */
export const SHORT_SESSION_SECONDS = 60 * 60 * 2;

const hasShortSession = (user: unknown) => {
    const roles = (user as Pick<User, "roles"> | null | undefined)?.roles;
    return (
        Array.isArray(roles) &&
        roles.some((role) => SHORT_SESSION_ROLES.includes(role))
    );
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
 * Payload signs every token with the collection's single tokenExpiration. For admins, sign it
 * again with SHORT_SESSION_SECONDS on login, refresh and password reset, so their session ends
 * after 2 hours whatever the cookie says. The admin panel's refresh keeps an active admin
 * signed in, 2 hours at a time.
 */
export const shortAdminSessions: CollectionAfterOperationHook = async ({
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
    if (!hasShortSession(res.user ?? req.user) && !hasShortSession(claims)) {
        return result;
    }

    const { exp, token: shortToken } = await jwtSign({
        fieldsToSign: claims,
        secret: req.payload.secret,
        tokenExpiration: SHORT_SESSION_SECONDS,
    });

    res[tokenKey] = shortToken;
    res.exp = exp;

    return result;
};

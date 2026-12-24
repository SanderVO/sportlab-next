import { pbkdf2, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import {
    AuthenticationError,
    type AfterErrorHook,
    type CollectionBeforeOperationHook,
} from "payload";

const hash = promisify(pbkdf2);

/**
 * Payload answers an unknown email address without hashing the password, and a locked account with
 * its own message. Both tell an outsider which addresses have an account. This does the same work
 * as a wrong password and gives the same answer.
 */
export const uniformLoginFailure: CollectionBeforeOperationHook = async ({
    args,
    operation,
    req,
}) => {
    if (operation !== "login") return;

    const { email, password } =
        (args as { data?: Record<string, unknown> }).data ?? {};

    // Payload refuses missing values itself, before it looks up the account.
    if (
        typeof email !== "string" ||
        !email.trim() ||
        typeof password !== "string" ||
        !password.trim()
    ) {
        return;
    }

    const user = await req.payload.db.findOne<{
        id: number;
        lockUntil?: string | null;
    }>({
        collection: "users",
        where: { email: { equals: email.toLowerCase().trim() } },
        req,
    });
    const isLocked =
        !!user?.lockUntil && new Date(user.lockUntil).getTime() > Date.now();

    if (user && !isLocked) return;

    await hash(
        password,
        randomBytes(32).toString("hex"),
        req.payload.config.auth.passwordHashIterations,
        32,
        "sha256",
    );

    throw new AuthenticationError(req.t);
};

/** For parallel attempts that reach the lock after the check above. */
export const hideLockedAccount: AfterErrorHook = ({
    error,
    graphqlResult,
    req,
}) => {
    // GraphQL wraps the error it was given.
    const { name: errorName } =
        (error as { originalError?: Error }).originalError ?? error;

    if (errorName !== "LockedAuth") return;

    const { message, name } = new AuthenticationError(req.t);

    return {
        response: { errors: [{ name, message }] },
        ...(graphqlResult && {
            graphqlResult: {
                ...graphqlResult,
                message,
                extensions: { ...graphqlResult.extensions, name },
            },
        }),
    };
};

"use server";

import type { User } from "@/payload-types";
import { message, type Language } from "@/utilities/messages";
import {
    cancelRegistration,
    isPublicApiError,
    joinWaitlist,
    leaveWaitlist,
    registerMember,
} from "@/utilities/eventRegistration";
import {
    getLessonActionContext,
    refreshMemberZone,
    type ActionResult,
} from "./lessonActionContext";

/**
 * An error for the member: what the event logic refused with, or a generic message for anything
 * else. Checks the fields instead of `instanceof APIError`: a production build bundles Payload
 * more than once, so an error thrown by a collection hook can come from another copy of the
 * class.
 */
const eventActionError = (
    error: unknown,
    language: Language,
): ActionResult => ({
    ok: false,
    error: isPublicApiError(error)
        ? error.message
        : message(language, "genericError"),
});

/** The signed-in member, or null for guests and MCP API keys (those aren't member sessions). */
const memberOf = (user: unknown): User | null => {
    if (!user || typeof user !== "object") return null;
    if (
        "collection" in user &&
        (user as { collection?: unknown }).collection === "payload-mcp-api-keys"
    ) {
        return null;
    }

    return user as User;
};

const validEventId = (eventId: number): boolean =>
    Number.isInteger(eventId) && eventId > 0;

/**
 * Registers the signed-in member for an event, and confirms a spot that was offered to them from
 * the waitlist. The shared sign-up logic decides whether it is allowed (spots left, sign-up
 * open) and answers in the member's language.
 */
export const registerForEvent = async (
    eventId: number,
): Promise<ActionResult> => {
    const {
        payload,
        user: authUser,
        language,
    } = await getLessonActionContext();
    const user = memberOf(authUser);

    if (!user) return { ok: false, error: message(language, "notSignedIn") };

    if (!validEventId(eventId)) {
        return { ok: false, error: message(language, "eventNotFound") };
    }

    try {
        // No request headers: the member zone answers in the language saved on the account.
        // The sign-up rate limits then count per account.
        await registerMember(payload, {
            eventId,
            user,
            headers: new Headers(),
        });

        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return eventActionError(error, language);
    }
};

/** Cancels the signed-in member's registration for an event, until the event starts. */
export const cancelEventRegistration = async (
    eventId: number,
): Promise<ActionResult> => {
    const {
        payload,
        user: authUser,
        language,
    } = await getLessonActionContext();
    const user = memberOf(authUser);

    if (!user) return { ok: false, error: message(language, "notSignedIn") };

    if (!validEventId(eventId)) {
        return { ok: false, error: message(language, "eventNotFound") };
    }

    try {
        await cancelRegistration(payload, {
            eventId,
            user,
            headers: new Headers(),
        });

        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return eventActionError(error, language);
    }
};

/** Puts the signed-in member on the waitlist of an event that is full. */
export const joinEventWaitlist = async (
    eventId: number,
): Promise<ActionResult> => {
    const {
        payload,
        user: authUser,
        language,
    } = await getLessonActionContext();
    const user = memberOf(authUser);

    if (!user) return { ok: false, error: message(language, "notSignedIn") };

    if (!validEventId(eventId)) {
        return { ok: false, error: message(language, "eventNotFound") };
    }

    try {
        await joinWaitlist(payload, { eventId, user });

        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return eventActionError(error, language);
    }
};

/**
 * Takes the signed-in member off an event's waitlist, offered spot or not. Never cancels a real
 * registration: that is what cancelEventRegistration is for.
 */
export const leaveEventWaitlist = async (
    eventId: number,
): Promise<ActionResult> => {
    const {
        payload,
        user: authUser,
        language,
    } = await getLessonActionContext();
    const user = memberOf(authUser);

    if (!user) return { ok: false, error: message(language, "notSignedIn") };

    if (!validEventId(eventId)) {
        return { ok: false, error: message(language, "eventNotFound") };
    }

    try {
        await leaveWaitlist(payload, { eventId, user });

        refreshMemberZone();

        return { ok: true };
    } catch (error) {
        return eventActionError(error, language);
    }
};

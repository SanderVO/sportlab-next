import {
    countTakenEventSpots,
    isOccupyingStatus,
} from "@/collections/EventRegistrations/capacity";
import {
    eventRegistrationEmail,
    eventRegistrationSubject,
} from "@/emails/eventRegistration";
import { loadEmailFooter } from "@/emails/footer";
import { EVENTS_PAGE_SLUG, eventPath } from "@/utilities/eventPaths";
import { eventOwnPlace } from "@/utilities/eventPlace";
import { getServerSideURL } from "@/utilities/getURL";
import {
    buildEventSignupStatus,
    getEventSignupState,
    type EventSignupResult,
    type EventSignupStatus,
} from "@/utilities/eventSignup";
import {
    languageOf,
    message,
    type Language,
    type MessageKey,
} from "@/utilities/messages";
import { verifyTurnstileToken } from "@/utilities/turnstile";
import { createAttemptLimit } from "@/utilities/attemptLimit";
import { getClientIp } from "@/utilities/clientIp";
import type { Event, EventRegistration, User } from "@/payload-types";
import { createHmac, timingSafeEqual } from "node:crypto";
import { APIError, ValidationError, type Payload, type Where } from "payload";
import { z } from "zod";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const signupIpLimit = createAttemptLimit({ max: 20, windowMs: HOUR_MS });
const signupEmailLimit = createAttemptLimit({ max: 5, windowMs: DAY_MS });
const cancelIpLimit = createAttemptLimit({ max: 30, windowMs: HOUR_MS });

const forbiddenName = /[<>/]|http/i;
// oxlint-disable-next-line no-control-regex -- rejecting control characters is the point
const controlCharacters = /[\u0000-\u001f\u007f]/;

const nameSchema = z
    .string()
    .trim()
    .min(1)
    .max(60)
    .refine(
        (value) => !controlCharacters.test(value) && !forbiddenName.test(value),
    );

const guestSignupSchema = z.object({
    firstName: nameSchema,
    lastName: nameSchema,
    email: z
        .string()
        .trim()
        .max(254)
        .pipe(z.email())
        .transform((value) => value.toLowerCase()),
});

type GuestSignupInput = z.infer<typeof guestSignupSchema>;

type SignupEvent = Pick<
    Event,
    | "id"
    | "title"
    | "startsAt"
    | "endsAt"
    | "location"
    | "address"
    | "eventStatus"
    | "signupEnabled"
    | "capacity"
    | "signupOpenAt"
    | "signupCloseAt"
    | "slug"
    | "_status"
>;

type GuestRegistrationOutcome = {
    registration: EventRegistration;
    firstName: string | null | undefined;
};

const tooManyRequests = (language: Language) =>
    new APIError(
        message(language, "eventSignupTooManyRequests"),
        429,
        undefined,
        true,
    );

const badRequest = (language: Language, key: MessageKey) =>
    new APIError(message(language, key), 400, undefined, true);

const guestValidationError = (language: Language, error: z.ZodError) => {
    const field = String(error.issues[0]?.path?.[0] ?? "");

    if (field === "email") {
        return badRequest(language, "eventSignupInvalidEmail");
    }

    return badRequest(language, "eventSignupInvalidName");
};

const signupStateError = (
    state: ReturnType<typeof getEventSignupState>,
    language: Language,
) => {
    if (state === "full") {
        return new APIError(
            message(language, "eventFull"),
            409,
            undefined,
            true,
        );
    }

    if (state === "disabled") {
        return badRequest(language, "eventSignupDisabled");
    }

    if (state === "notOpenYet") {
        return badRequest(language, "eventSignupNotOpenYet");
    }

    if (state === "closed") {
        return badRequest(language, "eventSignupClosed");
    }

    return null;
};

const findPublishedEvent = async (
    payload: Payload,
    eventId: number,
): Promise<SignupEvent | null> => {
    if (!Number.isInteger(eventId) || eventId <= 0) return null;

    const event = await payload
        .findByID({
            collection: "events",
            id: eventId,
            depth: 0,
            joins: false,
            select: {
                title: true,
                startsAt: true,
                endsAt: true,
                location: true,
                address: true,
                eventStatus: true,
                signupEnabled: true,
                capacity: true,
                signupOpenAt: true,
                signupCloseAt: true,
                slug: true,
                _status: true,
            },
            overrideAccess: true,
        })
        .catch(() => null);

    if (!event || event._status !== "published") return null;

    return event as SignupEvent;
};

const findRegistration = async (
    payload: Payload,
    where: Where,
): Promise<EventRegistration | null> => {
    const { docs } = await payload.find({
        collection: "event-registrations",
        where,
        limit: 1,
        depth: 0,
        overrideAccess: true,
    });

    return docs[0] ?? null;
};

type PublicApiError = Error & Pick<APIError, "data" | "status">;

/**
 * Whether an error is a Payload APIError whose message may be shown. Checks the fields instead
 * of `instanceof`: a production build bundles Payload more than once, so an error thrown by a
 * collection hook can come from another copy of the class.
 */
export const isPublicApiError = (error: unknown): error is PublicApiError =>
    error instanceof Error &&
    "isPublic" in error &&
    error.isPublic === true &&
    "status" in error &&
    typeof error.status === "number";

const isUniqueViolation = (error: unknown): boolean => {
    let current: unknown = error;

    for (let depth = 0; current && depth < 5; depth++) {
        const record = current as { code?: unknown; cause?: unknown };

        if (record.code === "23505") return true;

        current = record.cause;
    }

    return false;
};

const isValidationError = (error: unknown): boolean =>
    error instanceof ValidationError ||
    (error instanceof Error && error.name === "ValidationError") ||
    (isPublicApiError(error) &&
        error.status === 400 &&
        Boolean(
            error.data &&
            typeof error.data === "object" &&
            "errors" in error.data,
        ));

const isPublicConflict = (error: unknown): boolean =>
    isPublicApiError(error) && error.status === 409;

export const createEventCancelToken = (registrationId: number): string => {
    const secret = process.env.PAYLOAD_SECRET;

    if (!secret) {
        throw new Error("PAYLOAD_SECRET is not set");
    }

    return createHmac("sha256", secret)
        .update(`event-cancel:${registrationId}`)
        .digest("hex");
};

export const eventPageUrl = (event: Pick<Event, "slug">): string =>
    `${getServerSideURL()}${event.slug ? eventPath(event.slug) : `/${EVENTS_PAGE_SLUG}`}`;

export const eventCancelUrl = (registrationId: number): string =>
    `${getServerSideURL()}/event-afmelden#id=${registrationId}&token=${createEventCancelToken(registrationId)}`;

const validEventCancelToken = (
    registrationId: number,
    token: string,
): boolean => {
    const expected = Buffer.from(createEventCancelToken(registrationId));
    const received = Buffer.from(token);

    return (
        expected.length === received.length &&
        timingSafeEqual(expected, received)
    );
};

const sendRegistrationEmail = async (
    payload: Payload,
    {
        registration,
        event,
        language,
        to,
        firstName,
    }: {
        registration: EventRegistration;
        event: SignupEvent;
        language: Language;
        to: string;
        firstName: string | null | undefined;
    },
): Promise<void> => {
    try {
        await payload.sendEmail({
            to,
            subject: eventRegistrationSubject(language, event.title),
            html: eventRegistrationEmail({
                language,
                firstName,
                eventTitle: event.title,
                startsAt: event.startsAt,
                endsAt: event.endsAt ?? null,
                location: eventOwnPlace(event),
                eventUrl: eventPageUrl(event),
                cancelUrl: eventCancelUrl(registration.id),
                footer: await loadEmailFooter(payload),
            }),
        });
    } catch (error) {
        payload.logger.error({
            err: error instanceof Error ? error.name : "email",
            msg: `Could not send event registration email for registration ${registration.id}`,
        });
    }
};

export const getEventSignupStatus = async (
    payload: Payload,
    eventId: number,
    user: User | null,
): Promise<EventSignupStatus | null> => {
    const event = await findPublishedEvent(payload, eventId);

    if (!event) return null;

    const registration = user
        ? await findRegistration(payload, {
              and: [
                  { event: { equals: eventId } },
                  { user: { equals: user.id } },
              ],
          })
        : null;

    // An offered spot is the member's own reservation: leave it out, so they can confirm it
    // on the public page too. The site stays "full" for everyone else.
    const offeredRegistrationId =
        registration?.status === "waitlist" && registration.waitlistNotifiedAt
            ? registration.id
            : undefined;
    const taken = await countTakenEventSpots(
        { payload },
        eventId,
        offeredRegistrationId,
    );
    let member: EventSignupStatus["member"] = null;

    if (user) {
        member = {
            firstName: user.firstName ?? user.name ?? "",
            isRegistered: Boolean(
                registration && isOccupyingStatus(registration.status),
            ),
        };
    }

    return buildEventSignupStatus(event, taken, member);
};

const settleExistingGuestRegistration = async (
    payload: Payload,
    existing: EventRegistration,
    data: GuestSignupInput,
): Promise<GuestRegistrationOutcome> => {
    // An email address is not verified: never overwrite the stored details of an
    // existing registration. Only a cancelled registration takes the new details.
    if (isOccupyingStatus(existing.status)) {
        return {
            registration: existing,
            firstName: existing.guestFirstName,
        };
    }

    const registration = await payload.update({
        collection: "event-registrations",
        id: existing.id,
        data: {
            guestFirstName: data.firstName,
            guestLastName: data.lastName,
            status: "registered",
        },
        overrideAccess: true,
    });

    return { registration, firstName: data.firstName };
};

const saveGuestRegistration = async (
    payload: Payload,
    eventId: number,
    data: GuestSignupInput,
    existing: EventRegistration | null,
    language: Language,
): Promise<GuestRegistrationOutcome> => {
    if (existing) {
        return settleExistingGuestRegistration(payload, existing, data);
    }

    try {
        const registration = await payload.create({
            collection: "event-registrations",
            data: {
                event: eventId,
                guestFirstName: data.firstName,
                guestLastName: data.lastName,
                guestEmail: data.email,
                status: "registered",
            },
            overrideAccess: true,
        });

        return { registration, firstName: data.firstName };
    } catch (error) {
        if (isPublicConflict(error)) {
            throw new APIError(
                message(language, "eventFull"),
                409,
                undefined,
                true,
            );
        }

        if (isValidationError(error) || isUniqueViolation(error)) {
            const again = await findRegistration(payload, {
                and: [
                    { event: { equals: eventId } },
                    { guestEmail: { equals: data.email } },
                ],
            });

            if (again) {
                return settleExistingGuestRegistration(payload, again, data);
            }
        }

        throw error;
    }
};

export const registerGuest = async (
    payload: Payload,
    {
        eventId,
        input,
        headers,
    }: { eventId: number; input: unknown; headers: Headers },
): Promise<EventSignupResult> => {
    const language = languageOf(null, headers);
    const ip = getClientIp(headers) ?? "unknown";

    if (!signupIpLimit.take(`ip:${ip}`)) {
        throw tooManyRequests(language);
    }

    const parsed = guestSignupSchema.safeParse(input);

    if (!parsed.success) {
        throw guestValidationError(language, parsed.error);
    }

    const data: GuestSignupInput = parsed.data;

    if (!signupEmailLimit.take(`email:${data.email}`)) {
        throw tooManyRequests(language);
    }

    await verifyTurnstileToken({ headers, logger: payload.logger });

    const event = await findPublishedEvent(payload, eventId);

    if (!event) {
        throw new APIError(
            message(language, "eventNotFound"),
            404,
            undefined,
            true,
        );
    }

    const taken = await countTakenEventSpots({ payload }, eventId);
    const state = getEventSignupState(event, taken);
    const stateError = signupStateError(state, language);

    if (stateError) throw stateError;

    const existing = await findRegistration(payload, {
        and: [
            { event: { equals: eventId } },
            { guestEmail: { equals: data.email } },
        ],
    });

    const { registration, firstName } = await saveGuestRegistration(
        payload,
        eventId,
        data,
        existing,
        language,
    );

    await sendRegistrationEmail(payload, {
        registration,
        event,
        language,
        to: data.email,
        firstName,
    });

    return { ok: true };
};

/**
 * What a member's attempts are counted by: the IP address on the public endpoints, and the
 * account when there is none (the member zone's server actions), so members never share a limit.
 */
const memberLimitKey = (headers: Headers, user: User): string => {
    const ip = getClientIp(headers);

    return ip ? `ip:${ip}` : `user:${user.id}`;
};

export const registerMember = async (
    payload: Payload,
    {
        eventId,
        user,
        headers,
    }: { eventId: number; user: User; headers: Headers },
): Promise<EventSignupResult> => {
    const language = languageOf(user, headers);

    if (!signupIpLimit.take(memberLimitKey(headers, user))) {
        throw tooManyRequests(language);
    }

    const event = await findPublishedEvent(payload, eventId);

    if (!event) {
        throw new APIError(
            message(language, "eventNotFound"),
            404,
            undefined,
            true,
        );
    }

    const existing = await findRegistration(payload, {
        and: [{ event: { equals: eventId } }, { user: { equals: user.id } }],
    });

    // An offered spot is the member's own reservation: leave it out, so they can confirm it here.
    const offeredRegistrationId =
        existing?.status === "waitlist" && existing.waitlistNotifiedAt
            ? existing.id
            : undefined;
    const taken = await countTakenEventSpots(
        { payload },
        eventId,
        offeredRegistrationId,
    );
    const state = getEventSignupState(event, taken);
    const stateError = signupStateError(state, language);

    if (stateError) throw stateError;

    if (existing && isOccupyingStatus(existing.status)) {
        return { ok: true };
    }

    // Someone on the waitlist can only take a spot that was offered to them.
    if (existing?.status === "waitlist" && !existing.waitlistNotifiedAt) {
        throw badRequest(language, "eventNoSpotYet");
    }

    let registration: EventRegistration;

    if (existing) {
        try {
            registration = await payload.update({
                collection: "event-registrations",
                id: existing.id,
                data: { status: "registered" },
                user,
                overrideAccess: true,
            });
        } catch (error) {
            if (isPublicConflict(error)) {
                throw new APIError(
                    message(language, "eventFull"),
                    409,
                    undefined,
                    true,
                );
            }

            throw error;
        }
    } else {
        try {
            registration = await payload.create({
                collection: "event-registrations",
                data: { event: eventId, user: user.id, status: "registered" },
                user,
                overrideAccess: true,
            });
        } catch (error) {
            if (isPublicConflict(error)) {
                throw new APIError(
                    message(language, "eventFull"),
                    409,
                    undefined,
                    true,
                );
            }

            if (isValidationError(error) || isUniqueViolation(error)) {
                const again = await findRegistration(payload, {
                    and: [
                        { event: { equals: eventId } },
                        { user: { equals: user.id } },
                    ],
                });

                if (again) return { ok: true };
            }

            throw error;
        }
    }

    await sendRegistrationEmail(payload, {
        registration,
        event,
        language,
        to: user.email,
        firstName: user.firstName ?? user.name,
    });

    return { ok: true };
};

/**
 * Puts a member on the waitlist of a full event. Sign-up must otherwise be possible; whether
 * the event is really full is decided under the event row's lock, in the registrations' own
 * hooks. Access rules don't let members create registrations themselves, so this runs with
 * full access but as the member: the hooks still see who is asking.
 */
export const joinWaitlist = async (
    payload: Payload,
    { eventId, user }: { eventId: number; user: User },
): Promise<EventSignupResult> => {
    const language = languageOf(user);

    const event = await findPublishedEvent(payload, eventId);

    if (!event) {
        throw new APIError(
            message(language, "eventNotFound"),
            404,
            undefined,
            true,
        );
    }

    const existing = await findRegistration(payload, {
        and: [{ event: { equals: eventId } }, { user: { equals: user.id } }],
    });

    if (existing && existing.status !== "cancelled") {
        throw new APIError(
            message(
                language,
                isOccupyingStatus(existing.status)
                    ? "eventAlreadyRegistered"
                    : "alreadyOnWaitlist",
            ),
            400,
            undefined,
            true,
        );
    }

    // Sign-up must be possible: enabled, open, not cancelled or started. Full is not refused
    // here: it is what joining needs, and the hooks check it again under the lock.
    const taken = await countTakenEventSpots({ payload }, eventId);
    const state = getEventSignupState(event, taken);

    if (state === "disabled") {
        throw badRequest(language, "eventSignupDisabled");
    }

    if (state === "notOpenYet") {
        throw badRequest(language, "eventSignupNotOpenYet");
    }

    if (state === "closed") {
        throw badRequest(language, "eventSignupClosed");
    }

    if (existing) {
        await payload.update({
            collection: "event-registrations",
            id: existing.id,
            data: { status: "waitlist" },
            user,
            overrideAccess: true,
        });
    } else {
        await payload.create({
            collection: "event-registrations",
            data: { event: eventId, user: user.id, status: "waitlist" },
            user,
            overrideAccess: true,
        });
    }

    return { ok: true };
};

/**
 * Takes a member off an event's waitlist, until the event starts. Their offered spot, if any,
 * goes to the next member in line. Never cancels a real registration.
 */
export const leaveWaitlist = async (
    payload: Payload,
    { eventId, user }: { eventId: number; user: User },
): Promise<EventSignupResult> => {
    const language = languageOf(user);

    const event = await findPublishedEvent(payload, eventId);

    if (!event) {
        throw new APIError(
            message(language, "eventNotFound"),
            404,
            undefined,
            true,
        );
    }

    const registration = await findRegistration(payload, {
        and: [{ event: { equals: eventId } }, { user: { equals: user.id } }],
    });

    if (!registration || registration.status !== "waitlist") {
        throw badRequest(language, "eventNotOnWaitlist");
    }

    const startsAt = new Date(event.startsAt).getTime();

    if (Number.isFinite(startsAt) && Date.now() >= startsAt) {
        throw new APIError(
            message(language, "eventCancelClosed"),
            409,
            undefined,
            true,
        );
    }

    await payload.update({
        collection: "event-registrations",
        id: registration.id,
        data: { status: "cancelled" },
        user,
        overrideAccess: true,
    });

    return { ok: true };
};

const cancelExistingRegistration = async (
    payload: Payload,
    {
        registration,
        event,
        language,
        user,
    }: {
        registration: Pick<EventRegistration, "id" | "status" | "anonymizedAt">;
        event: Pick<Event, "startsAt">;
        language: Language;
        user?: User;
    },
): Promise<EventSignupResult> => {
    if (registration.status === "cancelled") {
        return { ok: true };
    }

    if (registration.anonymizedAt) {
        throw new APIError(
            message(language, "eventCancelAnonymized"),
            409,
            undefined,
            true,
        );
    }

    if (registration.status === "attended") {
        throw new APIError(
            message(language, "eventCancelAttended"),
            409,
            undefined,
            true,
        );
    }

    const startsAt = new Date(event.startsAt).getTime();

    if (Number.isFinite(startsAt) && Date.now() >= startsAt) {
        throw new APIError(
            message(language, "eventCancelClosed"),
            409,
            undefined,
            true,
        );
    }

    await payload.update({
        collection: "event-registrations",
        id: registration.id,
        data: { status: "cancelled" },
        ...(user ? { user } : {}),
        overrideAccess: true,
    });

    return { ok: true };
};

const invalidCancelError = (language: Language) =>
    new APIError(message(language, "eventCancelInvalid"), 400, undefined, true);

export const cancelRegistration = async (
    payload: Payload,
    options:
        | { registrationId: number; token: string; headers: Headers }
        | { eventId: number; user: User; headers: Headers },
): Promise<EventSignupResult> => {
    const limitKey =
        "user" in options
            ? memberLimitKey(options.headers, options.user)
            : `ip:${getClientIp(options.headers) ?? "unknown"}`;

    if (!cancelIpLimit.take(limitKey)) {
        throw tooManyRequests(
            languageOf(
                "user" in options ? options.user : null,
                options.headers,
            ),
        );
    }

    if ("registrationId" in options) {
        const defaultLanguage = languageOf(null, options.headers);
        const { registrationId, token } = options;

        if (
            !Number.isInteger(registrationId) ||
            !token ||
            !validEventCancelToken(registrationId, token)
        ) {
            throw invalidCancelError(defaultLanguage);
        }

        const registration = await payload
            .findByID({
                collection: "event-registrations",
                id: registrationId,
                depth: 1,
                select: {
                    status: true,
                    anonymizedAt: true,
                    event: true,
                    user: true,
                },
                overrideAccess: true,
            })
            .catch(() => null);

        if (!registration) {
            throw invalidCancelError(defaultLanguage);
        }

        const eventId =
            typeof registration.event === "object"
                ? registration.event.id
                : registration.event;
        const event = await payload
            .findByID({
                collection: "events",
                id: eventId,
                depth: 0,
                joins: false,
                select: { startsAt: true },
                overrideAccess: true,
            })
            .catch(() => null);

        if (!event) {
            throw invalidCancelError(defaultLanguage);
        }

        const owner =
            typeof registration.user === "object" ? registration.user : null;
        const language = languageOf(owner, options.headers);

        return cancelExistingRegistration(payload, {
            registration,
            event,
            language,
        });
    }

    const { eventId, user } = options;
    const language = languageOf(user, options.headers);
    const event = await findPublishedEvent(payload, eventId);

    if (!event) {
        throw new APIError(
            message(language, "eventNotFound"),
            404,
            undefined,
            true,
        );
    }

    const registration = await findRegistration(payload, {
        and: [{ event: { equals: eventId } }, { user: { equals: user.id } }],
    });

    if (!registration) {
        throw new APIError(
            message(language, "eventNotRegistered"),
            400,
            undefined,
            true,
        );
    }

    return cancelExistingRegistration(payload, {
        registration,
        event,
        language,
        user,
    });
};

/** Maps an error from the sign-up logic to the public result and HTTP status. */
export const signupResultForError = (
    error: unknown,
    language: Language,
): { result: EventSignupResult; status: number } => {
    if (isPublicApiError(error)) {
        return {
            result: { ok: false, error: error.message },
            status: error.status,
        };
    }

    return {
        result: { ok: false, error: message(language, "genericError") },
        status: 500,
    };
};

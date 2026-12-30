import {
    expect,
    test,
    type APIRequestContext,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { DAY, USERS, loginViaApi } from "./fixtures";
import { emailsTo, linkIn, requireMailpit, waitForEmail } from "./mailpit";

/** Payload only reads the auth cookie when the request carries an allowed Origin (csrf). */
const openContext = (
    playwright: PlaywrightWorkerArgs["playwright"],
    baseURL: string | undefined,
) =>
    playwright.request.newContext({
        baseURL,
        extraHTTPHeaders: { origin: baseURL! },
    });

const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const randomIp = () =>
    `10.${Math.floor(Math.random() * 250) + 1}.${Math.floor(Math.random() * 250) + 1}.${Math.floor(Math.random() * 250) + 1}`;

/** Longer than the millisecond of `waitlistedAt`, so two waitlist rows keep their order. */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type EventInput = {
    title?: string;
    startsAt: string;
    capacity?: number | null;
};

const createEvent = async (
    coach: APIRequestContext,
    data: EventInput,
): Promise<number> => {
    const res = await coach.post("/api/events", {
        data: {
            title: `E2E wachtlijst ${unique()}`,
            eventType: "special",
            location: "Testlocatie",
            signupEnabled: true,
            _status: "published",
            ...data,
        },
    });
    expect(res.status(), "POST /api/events").toBe(201);
    const body = (await res.json()) as { doc: { id: number } };

    return body.doc.id;
};

const deleteEvent = async (coach: APIRequestContext, eventId: number) => {
    const res = await coach.delete(`/api/events/${eventId}`);
    expect(res.ok(), `DELETE event ${eventId}`).toBeTruthy();
};

const future = (days = 7) =>
    new Date(Date.now() + days * DAY * 1000).toISOString();

/** A guest signs up through the public API, without a session. */
const signupGuest = (
    guest: APIRequestContext,
    eventId: number,
    email: string,
) =>
    guest.post(`/api/event-signup/${eventId}`, {
        headers: {
            "x-turnstile-token": "e2e",
            "x-forwarded-for": randomIp(),
        },
        data: { firstName: "Gast", lastName: "Deelnemer", email },
    });

/** The id of the user a context is logged in as. */
const userId = async (context: APIRequestContext) => {
    const res = await context.get("/api/users/me");
    expect(res.ok(), "GET /api/users/me").toBeTruthy();

    return ((await res.json()) as { user: { id: number } }).user.id;
};

/** Staff can put a member on the waitlist at any time; members join through their own actions. */
const createRegistration = async (
    coach: APIRequestContext,
    eventId: number,
    memberId: number,
    status: string,
): Promise<number> => {
    const res = await coach.post("/api/event-registrations", {
        data: { event: eventId, user: memberId, status },
    });
    expect(res.status(), "POST event-registration").toBe(201);

    return ((await res.json()) as { doc: { id: number } }).doc.id;
};

const registration = async (
    coach: APIRequestContext,
    registrationId: number,
) => {
    const res = await coach.get(`/api/event-registrations/${registrationId}`);
    expect(res.ok(), "GET event-registration").toBeTruthy();

    return (await res.json()) as {
        status: string;
        waitlistedAt: string | null;
        waitlistNotifiedAt: string | null;
    };
};

const guestRegistrationId = async (
    coach: APIRequestContext,
    eventId: number,
    email: string,
) => {
    const res = await coach.get(
        `/api/event-registrations?where[event][equals]=${eventId}&where[guestEmail][equals]=${encodeURIComponent(email)}&depth=0&limit=1`,
    );
    expect(res.ok(), "GET event-registrations").toBeTruthy();

    return ((await res.json()) as { docs: Array<{ id: number }> }).docs[0]?.id;
};

const signupStatus = async (context: APIRequestContext, eventId: number) => {
    const res = await context.get(`/api/event-signup/${eventId}`);
    expect(res.status(), "GET event-signup status").toBe(200);

    return (await res.json()) as {
        state: string;
        spotsLeft: number | null;
        member: { isRegistered: boolean } | null;
    };
};

const signupError = async (
    context: APIRequestContext,
    eventId: number,
): Promise<{ status: number; error: string }> => {
    const res = await context.post(`/api/event-signup/${eventId}`, {
        headers: {
            "content-type": "application/json",
            "x-forwarded-for": randomIp(),
        },
        data: {},
    });

    return {
        status: res.status(),
        error: ((await res.json()) as { error: string }).error,
    };
};

test.describe("Event waitlist", () => {
    test.beforeEach(requireMailpit);

    test("a cancelled spot is offered to the waiting member, who confirms it", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            const title = `E2E aanbod ${unique()}`;
            eventId = await createEvent(coach, {
                title,
                startsAt: future(),
                capacity: 1,
            });
            const guestEmail = `aanbod-${unique()}@example.test`;
            expect(
                (await signupGuest(guest, eventId, guestEmail)).status(),
            ).toBe(200);

            const memberWaitlistId = await createRegistration(
                coach,
                eventId,
                await userId(member),
                "waitlist",
            );
            const waiting = await registration(coach, memberWaitlistId);
            expect(waiting.status).toBe("waitlist");
            expect(waiting.waitlistedAt).toBeTruthy();
            expect(waiting.waitlistNotifiedAt).toBeNull();

            // A full event with an unoffered waiter stays full, with no free spot to take.
            expect((await signupStatus(member, eventId)).state).toBe("full");
            expect((await signupError(member, eventId)).status).toBe(409);

            const since = new Date();
            const guestId = await guestRegistrationId(
                coach,
                eventId,
                guestEmail,
            );
            const cancel = await coach.patch(
                `/api/event-registrations/${guestId}`,
                { data: { status: "cancelled" } },
            );
            expect(cancel.ok(), "PATCH guest registration").toBeTruthy();

            const email = await waitForEmail(USERS.member.email, { since });
            expect(email.Subject).toBe("Er is een plek vrijgekomen");
            expect(email.Text).toContain(
                `Hoi ${USERS.member.firstName}, er is een plek vrijgekomen voor ${title}. Je stond op de wachtlijst.`,
            );
            expect(email.Text).toMatch(
                /Datum: .+\s+Tijd: .+\s+Locatie: Testlocatie/,
            );
            expect(linkIn(email, `/dashboard/events/${eventId}`)).toBeTruthy();
            expect(linkIn(email, "/event-afmelden#")).toBeTruthy();

            const offered = await registration(coach, memberWaitlistId);
            expect(offered.waitlistNotifiedAt).toBeTruthy();

            // The offered spot is reserved: for everyone else the event stays full.
            expect(await signupStatus(guest, eventId)).toMatchObject({
                state: "full",
                spotsLeft: 0,
            });
            expect(
                (
                    await signupGuest(
                        guest,
                        eventId,
                        `vol-${unique()}@example.test`,
                    )
                ).status(),
            ).toBe(409);

            // The offered member's own reservation doesn't count against them.
            const memberStatus = await signupStatus(member, eventId);
            expect(memberStatus.state).toBe("open");
            expect(memberStatus.member?.isRegistered).toBe(false);

            const confirm = await member.post(`/api/event-signup/${eventId}`, {
                headers: {
                    "content-type": "application/json",
                    "x-forwarded-for": randomIp(),
                },
                data: {},
            });
            expect(confirm.status(), "POST member sign-up").toBe(200);
            expect(await confirm.json()).toEqual({ ok: true });

            expect((await registration(coach, memberWaitlistId)).status).toBe(
                "registered",
            );
            expect(
                (await signupStatus(member, eventId)).member?.isRegistered,
            ).toBe(true);
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await member.dispose();
            await guest.dispose();
        }
    });

    test("a member waiting without an offer cannot take a spot", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        const eventIds: number[] = [];

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            const fullEventId = await createEvent(coach, {
                startsAt: future(),
                capacity: 1,
            });
            eventIds.push(fullEventId);
            expect(
                (
                    await signupGuest(
                        guest,
                        fullEventId,
                        `zonder-aanbod-${unique()}@example.test`,
                    )
                ).status(),
            ).toBe(200);

            await createRegistration(
                coach,
                fullEventId,
                await userId(member),
                "waitlist",
            );

            // The event is full, so there is no spot for the waiting member.
            const full = await signupError(member, fullEventId);
            expect(full.status).toBe(409);
            expect(full.error).toBe("Dit evenement is vol.");

            // Even with spots free (staff put them on the waitlist anyway), only an offer
            // unlocks a spot.
            const openEventId = await createEvent(coach, {
                startsAt: future(),
                capacity: 2,
            });
            eventIds.push(openEventId);
            await createRegistration(
                coach,
                openEventId,
                await userId(member),
                "waitlist",
            );

            const noOffer = await signupError(member, openEventId);
            expect(noOffer.status).toBe(400);
            expect(noOffer.error).toBe(
                "Er is nog geen plek voor je vrijgekomen.",
            );
        } finally {
            for (const id of eventIds) await deleteEvent(coach, id);
            await coach.dispose();
            await member.dispose();
            await guest.dispose();
        }
    });

    test("raising the capacity offers a spot to the waiting member", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            eventId = await createEvent(coach, {
                startsAt: future(),
                capacity: 1,
            });
            expect(
                (
                    await signupGuest(
                        guest,
                        eventId,
                        `ruimte-${unique()}@example.test`,
                    )
                ).status(),
            ).toBe(200);
            const memberWaitlistId = await createRegistration(
                coach,
                eventId,
                await userId(member),
                "waitlist",
            );
            expect(
                (await registration(coach, memberWaitlistId))
                    .waitlistNotifiedAt,
            ).toBeNull();

            const since = new Date();
            const raise = await coach.patch(`/api/events/${eventId}`, {
                data: { capacity: 2, _status: "published" },
            });
            expect(raise.ok(), "PATCH event capacity").toBeTruthy();

            const email = await waitForEmail(USERS.member.email, { since });
            expect(email.Subject).toBe("Er is een plek vrijgekomen");
            expect(
                (await registration(coach, memberWaitlistId))
                    .waitlistNotifiedAt,
            ).toBeTruthy();
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await member.dispose();
            await guest.dispose();
        }
    });

    test("spots go to the members in the order they joined the waitlist", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            eventId = await createEvent(coach, {
                startsAt: future(),
                capacity: 1,
            });
            const guestEmail = `volgorde-${unique()}@example.test`;
            expect(
                (await signupGuest(guest, eventId, guestEmail)).status(),
            ).toBe(200);

            const first = await createRegistration(
                coach,
                eventId,
                await userId(member),
                "waitlist",
            );
            await wait(25);
            const second = await createRegistration(
                coach,
                eventId,
                await userId(coach),
                "waitlist",
            );

            const since = new Date();
            const guestId = await guestRegistrationId(
                coach,
                eventId,
                guestEmail,
            );
            const cancel = await coach.patch(
                `/api/event-registrations/${guestId}`,
                { data: { status: "cancelled" } },
            );
            expect(cancel.ok(), "PATCH guest registration").toBeTruthy();

            // The first in line gets the offer; the second stays waiting.
            expect(
                (await registration(coach, first)).waitlistNotifiedAt,
            ).toBeTruthy();
            expect(
                (await registration(coach, second)).waitlistNotifiedAt,
            ).toBeNull();

            await waitForEmail(USERS.member.email, { since });
            expect(await emailsTo(USERS.coach.email, since)).toHaveLength(0);

            // An offered member who leaves passes the spot to the next in line.
            const leave = await coach.patch(
                `/api/event-registrations/${first}`,
                { data: { status: "cancelled" } },
            );
            expect(leave.ok(), "PATCH offered registration").toBeTruthy();

            const secondEmail = await waitForEmail(USERS.coach.email, {
                since,
            });
            expect(secondEmail.Subject).toBe("Er is een plek vrijgekomen");
            expect(
                (await registration(coach, second)).waitlistNotifiedAt,
            ).toBeTruthy();
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await member.dispose();
            await guest.dispose();
        }
    });

    test("deleting an event with waiting members sends no offer email", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            eventId = await createEvent(coach, {
                startsAt: future(),
                capacity: 1,
            });
            expect(
                (
                    await signupGuest(
                        guest,
                        eventId,
                        `weg-${unique()}@example.test`,
                    )
                ).status(),
            ).toBe(200);
            await createRegistration(
                coach,
                eventId,
                await userId(member),
                "waitlist",
            );

            // Deleting the event deletes its registrations: that must not free "spots" and
            // email the waiting member about an event that no longer exists.
            const deletedId = eventId;
            const since = new Date();
            await deleteEvent(coach, deletedId);
            eventId = undefined;

            expect(await emailsTo(USERS.member.email, since)).toHaveLength(0);

            const registrations = await coach.get(
                `/api/event-registrations?where[event][equals]=${deletedId}&depth=0&limit=1`,
            );
            expect(registrations.ok(), "GET event-registrations").toBeTruthy();
            expect(
                ((await registrations.json()) as { totalDocs: number })
                    .totalDocs,
            ).toBe(0);
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await member.dispose();
            await guest.dispose();
        }
    });
});

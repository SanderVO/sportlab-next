import {
    expect,
    test,
    type APIRequestContext,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { DAY, HOUR, USERS, loginViaApi, readState } from "./fixtures";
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

type EventInput = {
    title?: string;
    startsAt: string;
    endsAt?: string | null;
    location?: string | null;
    signupEnabled?: boolean;
    capacity?: number | null;
    signupOpenAt?: string | null;
    signupCloseAt?: string | null;
    eventStatus?: "scheduled" | "rescheduled" | "cancelled";
    previousStartsAt?: string | null;
    address?: {
        streetAddress?: string;
        postalCode?: string;
        addressLocality?: string;
    };
};

const createEvent = async (
    coach: APIRequestContext,
    data: EventInput,
    { draft = false }: { draft?: boolean } = {},
) => {
    const res = await coach.post(
        draft ? "/api/events?draft=true" : "/api/events",
        {
            data: {
                title: `E2E event ${unique()}`,
                eventType: "special",
                location: "Testlocatie",
                signupEnabled: true,
                ...(draft ? {} : { _status: "published" }),
                ...data,
            },
        },
    );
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

const signupGuest = (
    context: APIRequestContext,
    eventId: number,
    data: {
        firstName: string;
        lastName: string;
        email: string;
        phone?: string;
    },
    ip = randomIp(),
) =>
    context.post(`/api/event-signup/${eventId}`, {
        headers: {
            "x-turnstile-token": "e2e",
            "x-forwarded-for": ip,
        },
        data,
    });

const registrationsForEvent = async (
    coach: APIRequestContext,
    eventId: number,
) => {
    const res = await coach.get(
        `/api/event-registrations?where[event][equals]=${eventId}&depth=0&limit=100`,
    );
    expect(res.ok(), "GET event-registrations").toBeTruthy();

    return (await res.json()) as {
        docs: Array<{
            id: number;
            status: string;
            guestFirstName?: string | null;
            guestLastName?: string | null;
            guestEmail?: string | null;
            guestPhone?: string | null;
            anonymizedAt?: string | null;
            createdAt: string;
        }>;
        totalDocs: number;
    };
};

test.describe("Event sign-up", () => {
    test("a guest signs up and the same email again gives the same answer with one registration", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            eventId = await createEvent(coach, { startsAt: future() });
            const email = `gast-${unique()}@example.test`;
            const data = {
                firstName: "Gast",
                lastName: "Deelnemer",
                email,
                phone: "0612345678",
            };

            const first = await signupGuest(guest, eventId, data);
            expect(first.status()).toBe(200);
            expect(await first.json()).toEqual({ ok: true });

            const second = await signupGuest(guest, eventId, {
                ...data,
                firstName: "Ander",
                lastName: "Naam",
                phone: "0699999999",
            });
            expect(second.status()).toBe(200);
            expect(await second.json()).toEqual({ ok: true });

            const registrations = await registrationsForEvent(coach, eventId);
            expect(registrations.totalDocs).toBe(1);
            expect(registrations.docs[0]?.guestEmail).toBe(email);
            expect(registrations.docs[0]?.status).toBe("registered");
            expect(registrations.docs[0]?.guestFirstName).toBe("Gast");
            expect(registrations.docs[0]?.guestLastName).toBe("Deelnemer");
            expect(registrations.docs[0]?.guestPhone).toBe("0612345678");

            const statusRes = await guest.get(`/api/event-signup/${eventId}`);
            expect(statusRes.status()).toBe(200);
            expect(statusRes.headers()["cache-control"]).toContain("no-store");
            const status = (await statusRes.json()) as {
                state: string;
                capacity: number | null;
                spotsLeft: number | null;
                opensAt: string | null;
                member: unknown;
            };
            expect(status.state).toBe("open");
            expect(status.capacity).toBeNull();
            expect(status.spotsLeft).toBeNull();
            expect(status.opensAt).toBeNull();
            expect(status.member).toBeNull();
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await guest.dispose();
        }
    });

    test("parallel sign-ups with the same email all succeed with one registration", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            eventId = await createEvent(coach, { startsAt: future() });
            const email = `parallel-${unique()}@example.test`;

            const responses = await Promise.all(
                ["Een", "Twee", "Drie", "Vier"].map((name) =>
                    signupGuest(guest, eventId!, {
                        firstName: name,
                        lastName: "Gast",
                        email,
                    }),
                ),
            );

            for (const response of responses) {
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            }

            const registrations = await registrationsForEvent(coach, eventId);
            expect(registrations.totalDocs).toBe(1);
            expect(registrations.docs[0]?.guestEmail).toBe(email);
            expect(registrations.docs[0]?.status).toBe("registered");
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await guest.dispose();
        }
    });

    test("parallel sign-ups by one member all succeed with one registration", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            eventId = await createEvent(coach, { startsAt: future() });

            const responses = await Promise.all(
                [1, 2, 3, 4].map(() =>
                    member.post(`/api/event-signup/${eventId}`, {
                        headers: { "x-forwarded-for": randomIp() },
                        data: {},
                    }),
                ),
            );

            for (const response of responses) {
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            }

            const registrations = await registrationsForEvent(coach, eventId);
            expect(registrations.totalDocs).toBe(1);
            expect(registrations.docs[0]?.status).toBe("registered");
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await member.dispose();
        }
    });

    test("a capacity of 1 makes the next guest get 409 and the status say full", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            eventId = await createEvent(coach, {
                startsAt: future(),
                capacity: 1,
            });
            const firstEmail = `vol-${unique()}@example.test`;

            const first = await signupGuest(guest, eventId, {
                firstName: "Eerste",
                lastName: "Gast",
                email: firstEmail,
            });
            expect(first.status()).toBe(200);

            const statusRes = await guest.get(`/api/event-signup/${eventId}`);
            expect(statusRes.status()).toBe(200);
            const status = (await statusRes.json()) as {
                state: string;
                capacity: number;
                spotsLeft: number;
            };
            expect(status.state).toBe("full");
            expect(status.capacity).toBe(1);
            expect(status.spotsLeft).toBe(0);

            const second = await signupGuest(guest, eventId, {
                firstName: "Tweede",
                lastName: "Gast",
                email: `vol-${unique()}@example.test`,
            });
            expect(second.status()).toBe(409);
            expect(((await second.json()) as { ok: boolean }).ok).toBe(false);

            // A full event answers the same for an already registered email.
            const again = await signupGuest(guest, eventId, {
                firstName: "Eerste",
                lastName: "Gast",
                email: firstEmail,
            });
            expect(again.status()).toBe(409);

            const registrations = await registrationsForEvent(coach, eventId);
            expect(registrations.totalDocs).toBe(1);
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await guest.dispose();
        }
    });

    test("two parallel sign-ups for the last spot: exactly one wins", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            eventId = await createEvent(coach, {
                startsAt: future(),
                capacity: 1,
            });

            const [a, b] = await Promise.all([
                signupGuest(guest, eventId, {
                    firstName: "Race",
                    lastName: "Een",
                    email: `race-${unique()}@example.test`,
                }),
                signupGuest(guest, eventId, {
                    firstName: "Race",
                    lastName: "Twee",
                    email: `race-${unique()}@example.test`,
                }),
            ]);

            expect([a.status(), b.status()].sort((x, y) => x - y)).toEqual([
                200, 409,
            ]);

            const registrations = await registrationsForEvent(coach, eventId);
            expect(registrations.totalDocs).toBe(1);

            const statusRes = await guest.get(`/api/event-signup/${eventId}`);
            const status = (await statusRes.json()) as { state: string };
            expect(status.state).toBe("full");
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await guest.dispose();
        }
    });

    test("a member signs up and cancels", async ({ playwright, baseURL }) => {
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            eventId = await createEvent(coach, { startsAt: future() });

            type Status = {
                state: string;
                member: { firstName: string; isRegistered: boolean } | null;
            };

            const beforeRes = await member.get(`/api/event-signup/${eventId}`);
            expect(beforeRes.status()).toBe(200);
            const before = (await beforeRes.json()) as Status;
            expect(before.member).toEqual({
                firstName: USERS.member.firstName,
                isRegistered: false,
            });

            const signup = await member.post(`/api/event-signup/${eventId}`, {
                headers: { "x-forwarded-for": randomIp() },
                data: {},
            });
            expect(signup.status()).toBe(200);
            expect(await signup.json()).toEqual({ ok: true });

            const afterSignup = (await (
                await member.get(`/api/event-signup/${eventId}`)
            ).json()) as Status;
            expect(afterSignup.member?.isRegistered).toBe(true);

            const cancel = await member.delete(`/api/event-signup/${eventId}`, {
                headers: {
                    "content-type": "application/json",
                    "x-forwarded-for": randomIp(),
                },
            });
            expect(cancel.status()).toBe(200);
            expect(await cancel.json()).toEqual({ ok: true });

            const afterCancel = (await (
                await member.get(`/api/event-signup/${eventId}`)
            ).json()) as Status;
            expect(afterCancel.member?.isRegistered).toBe(false);

            const registrations = await registrationsForEvent(coach, eventId);
            expect(registrations.totalDocs).toBe(1);
            expect(registrations.docs[0]?.status).toBe("cancelled");
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await member.dispose();
        }
    });

    test("a member signs up and cancels on the event page", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(page.request, USERS.member.email);
            eventId = await createEvent(coach, { startsAt: future() });

            const res = await coach.get(`/api/events/${eventId}`);
            const { slug } = (await res.json()) as { slug: string };

            await page.goto(`/evenementen/${slug}`);
            await page.getByRole("button", { name: "Schrijf je in" }).click();
            await expect(
                page.getByText("Je staat ingeschreven."),
            ).toBeVisible();

            await page.reload();
            await page.getByRole("button", { name: "Afmelden" }).click();
            await expect(
                page.getByRole("button", { name: "Schrijf je in" }),
            ).toBeVisible();
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
        }
    });

    test("the event page describes the event to search engines", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const eventIds: number[] = [];

        const openEvent = async (data: EventInput) => {
            const id = await createEvent(coach, data);
            eventIds.push(id);
            const res = await coach.get(`/api/events/${id}`);
            const { slug } = (await res.json()) as { slug: string };
            await page.goto(`/evenementen/${slug}`);

            return JSON.parse(
                (await page.locator("#event-jsonld").textContent()) ?? "",
            ) as Record<string, unknown>;
        };

        try {
            await loginViaApi(coach, USERS.coach.email);

            const moved = await openEvent({
                startsAt: future(14),
                previousStartsAt: future(7),
                eventStatus: "rescheduled",
                capacity: 12,
                location: "Stadspark",
                address: {
                    streetAddress: "Teststraat 1",
                    postalCode: "9711 AB",
                    addressLocality: "Groningen",
                },
            });
            expect(moved).toMatchObject({
                eventStatus: "https://schema.org/EventRescheduled",
                previousStartDate: expect.any(String),
                isAccessibleForFree: true,
                maximumAttendeeCapacity: 12,
                offers: { price: 0, priceCurrency: "EUR" },
                organizer: { "@id": expect.stringMatching(/\/#organization$/) },
                location: {
                    name: "Stadspark",
                    address: { streetAddress: "Teststraat 1" },
                },
            });
            await expect(
                page.getByText("Teststraat 1, 9711 AB Groningen"),
            ).toBeVisible();
            await expect(
                page.getByText(/Dit evenement is verplaatst naar/),
            ).toBeVisible();

            // Without its own address the event is at Sportlab.
            const organization = (await (
                await coach.get("/api/globals/organization")
            ).json()) as { address?: { streetAddress?: string | null } };
            const cancelled = await openEvent({
                startsAt: future(),
                eventStatus: "cancelled",
            });
            const place = cancelled.location as {
                address?: { streetAddress?: string };
            };
            expect(place.address?.streetAddress).toBe(
                organization.address?.streetAddress ?? undefined,
            );
            expect(cancelled.eventStatus).toBe(
                "https://schema.org/EventCancelled",
            );
            expect(cancelled.offers).toBeUndefined();
            await expect(
                page.getByText("Dit evenement gaat niet door."),
            ).toBeVisible();
            await expect(page.locator("#inschrijven")).toHaveCount(0);
        } finally {
            for (const id of eventIds) await deleteEvent(coach, id);
            await coach.dispose();
        }
    });

    test("a guest gets a confirmation email and cancels with its link", async ({
        page,
        playwright,
        baseURL,
    }) => {
        await requireMailpit();
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        const since = new Date();
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            const title = `E2E mail ${unique()}`;
            eventId = await createEvent(coach, { title, startsAt: future() });
            const data = {
                firstName: "Gijs",
                lastName: "Deelnemer",
                email: `mail-${unique()}@example.test`,
            };

            expect((await signupGuest(guest, eventId, data)).status()).toBe(
                200,
            );
            const email = await waitForEmail(data.email, { since });
            expect(email.Subject).toBe(`Je inschrijving voor ${title}`);
            expect(email.HTML).toContain("Hoi Gijs");

            // Someone else using the address doesn't get their own name into the email.
            await signupGuest(guest, eventId, { ...data, firstName: "Ander" });
            const repeated = await waitForEmail(data.email, {
                since,
                count: 2,
            });
            expect(repeated.HTML).toContain("Hoi Gijs");
            expect(repeated.HTML).not.toContain("Ander");

            await page.goto(linkIn(email, "/evenementen/"));
            await expect(
                page.getByRole("heading", { level: 1, name: title }),
            ).toBeVisible();

            await page.goto(linkIn(email, "/event-afmelden#"));
            await page.getByRole("button", { name: "Afmelden" }).click();
            await expect(page.getByText("Je bent afgemeld.")).toBeVisible();

            const { docs } = await registrationsForEvent(coach, eventId);
            expect(docs.map(({ status }) => status)).toEqual(["cancelled"]);
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await guest.dispose();
        }
    });

    test("the public page follows a new slug and unpublishing", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const visitor = await openContext(playwright, baseURL);
        const slug = `e2e-slug-${unique()}`;
        const status = async (path: string) =>
            (await visitor.get(`/evenementen/${path}`)).status();
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            eventId = await createEvent(coach, { startsAt: future() });
            const update = async (data: object) => {
                const res = await coach.patch(`/api/events/${eventId}`, {
                    data,
                });
                expect(res.ok(), "PATCH event").toBeTruthy();
            };

            await update({ slug, generateSlug: false, _status: "published" });
            expect(await status(slug)).toBe(200);

            await update({ slug: `${slug}-nieuw`, _status: "published" });
            expect(await status(slug)).toBe(404);
            expect(await status(`${slug}-nieuw`)).toBe(200);

            await update({ _status: "draft" });
            expect(await status(`${slug}-nieuw`)).toBe(404);
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await visitor.dispose();
        }
    });

    test("participants get an email when the event is moved or cancelled", async ({
        page,
        playwright,
        baseURL,
    }) => {
        await requireMailpit();
        const coach = await openContext(playwright, baseURL);
        const member = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        const guestEmail = `mee-${unique()}@example.test`;
        const cancelledEmail = `afgemeld-${unique()}@example.test`;
        const title = `E2E wijziging ${unique()}`;
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(member, USERS.member.email);
            eventId = await createEvent(coach, { title, startsAt: future(7) });

            for (const email of [guestEmail, cancelledEmail]) {
                const res = await signupGuest(guest, eventId, {
                    firstName: "Gijs",
                    lastName: "Deelnemer",
                    email,
                });
                expect(res.status()).toBe(200);
            }

            const signup = await member.post(`/api/event-signup/${eventId}`, {
                headers: { "x-forwarded-for": randomIp() },
                data: {},
            });
            expect(signup.status()).toBe(200);

            const { docs } = await registrationsForEvent(coach, eventId);
            const left = docs.find((doc) => doc.guestEmail === cancelledEmail);
            const leave = await coach.patch(
                `/api/event-registrations/${left?.id}`,
                { data: { status: "cancelled" } },
            );
            expect(leave.ok()).toBeTruthy();

            const since = new Date();
            const update = async (data: object, query = "") => {
                const res = await coach.patch(
                    `/api/events/${eventId}${query}`,
                    { data },
                );
                expect(res.ok(), "PATCH event").toBeTruthy();
            };

            // A draft is not public yet, and "moved" without another date says nothing new.
            await update(
                { eventStatus: "cancelled", _status: "draft" },
                "?draft=true",
            );
            await update({ eventStatus: "rescheduled", _status: "published" });
            await update({ startsAt: future(14), _status: "published" });

            const moved = await waitForEmail(guestEmail, { since });
            expect(moved.Subject).toBe(`${title} is verplaatst`);
            expect(moved.HTML).toContain("Hoi Gijs,");
            expect(moved.HTML).toContain("Eerst gepland op");
            const memberMoved = await waitForEmail(USERS.member.email, {
                since,
            });
            expect(memberMoved.Subject).toBe(`${title} is verplaatst`);

            const event = (await (
                await coach.get(`/api/events/${eventId}`)
            ).json()) as { previousStartsAt: string | null };
            expect(event.previousStartsAt).toBeTruthy();

            await page.goto(linkIn(moved, "/event-afmelden#"));
            await expect(
                page.getByRole("button", { name: "Afmelden" }),
            ).toBeVisible();

            // Another change doesn't send anything; cancelling does.
            await update({ description: "Nieuw", _status: "published" });
            await update({ eventStatus: "cancelled", _status: "published" });

            for (const email of [guestEmail, USERS.member.email]) {
                const cancelled = await waitForEmail(email, {
                    since,
                    count: 2,
                });
                expect(cancelled.Subject).toBe(`${title} gaat niet door`);
            }

            expect(await emailsTo(cancelledEmail, since)).toHaveLength(0);
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await member.dispose();
            await guest.dispose();
        }
    });

    test("a wrong cancel token is refused with one generic error and the right token works", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        const state = readState();

        try {
            await loginViaApi(coach, USERS.coach.email);
            const wrongToken = "0".repeat(64);

            const wrongExisting = await guest.post("/api/event-signup/cancel", {
                data: {
                    id: state.eventCancel.registrationId,
                    token: wrongToken,
                },
            });
            const wrongMissing = await guest.post("/api/event-signup/cancel", {
                data: {
                    id: state.eventCancel.registrationId + 999999,
                    token: wrongToken,
                },
            });
            expect(wrongExisting.status()).toBe(400);
            expect(wrongMissing.status()).toBe(400);
            expect(await wrongExisting.json()).toEqual(
                await wrongMissing.json(),
            );

            const right = await guest.post("/api/event-signup/cancel", {
                data: {
                    id: state.eventCancel.registrationId,
                    token: state.eventCancel.token,
                },
            });
            expect(right.status()).toBe(200);
            expect(await right.json()).toEqual({ ok: true });

            const registration = await coach.get(
                `/api/event-registrations/${state.eventCancel.registrationId}`,
            );
            expect(registration.ok()).toBeTruthy();
            const doc = (await registration.json()) as { status: string };
            expect(doc.status).toBe("cancelled");

            const again = await guest.post("/api/event-signup/cancel", {
                data: {
                    id: state.eventCancel.registrationId,
                    token: state.eventCancel.token,
                },
            });
            expect(again.status()).toBe(200);
            expect(await again.json()).toEqual({ ok: true });
        } finally {
            await coach.dispose();
            await guest.dispose();
        }
    });

    test("sign-up is refused when disabled, closed or a draft", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        const eventIds: number[] = [];

        try {
            await loginViaApi(coach, USERS.coach.email);
            const disabledId = await createEvent(coach, {
                startsAt: future(),
                signupEnabled: false,
            });
            eventIds.push(disabledId);
            const closedId = await createEvent(coach, {
                startsAt: new Date(Date.now() - HOUR * 1000).toISOString(),
                signupEnabled: true,
            });
            eventIds.push(closedId);
            const draftId = await createEvent(
                coach,
                { startsAt: future(), signupEnabled: true },
                { draft: true },
            );
            eventIds.push(draftId);

            const cancelledId = await createEvent(coach, {
                startsAt: future(),
                eventStatus: "cancelled",
            });
            eventIds.push(cancelledId);

            const guestData = (suffix: string) => ({
                firstName: "Gast",
                lastName: suffix,
                email: `${suffix}-${unique()}@example.test`,
            });

            const disabledRes = await signupGuest(
                guest,
                disabledId,
                guestData("disabled"),
            );
            expect(disabledRes.status()).toBe(400);
            expect(((await disabledRes.json()) as { ok: boolean }).ok).toBe(
                false,
            );

            const closedRes = await signupGuest(
                guest,
                closedId,
                guestData("closed"),
            );
            expect(closedRes.status()).toBe(400);
            expect(((await closedRes.json()) as { ok: boolean }).ok).toBe(
                false,
            );

            const cancelledRes = await signupGuest(
                guest,
                cancelledId,
                guestData("cancelled"),
            );
            expect(cancelledRes.status()).toBe(400);

            const draftRes = await signupGuest(
                guest,
                draftId,
                guestData("draft"),
            );
            expect(draftRes.status()).toBe(404);
            expect(((await draftRes.json()) as { ok: boolean }).ok).toBe(false);

            const disabledStatus = await guest.get(
                `/api/event-signup/${disabledId}`,
            );
            expect(disabledStatus.status()).toBe(200);
            expect(
                ((await disabledStatus.json()) as { state: string }).state,
            ).toBe("disabled");

            const closedStatus = await guest.get(
                `/api/event-signup/${closedId}`,
            );
            expect(closedStatus.status()).toBe(200);
            expect(
                ((await closedStatus.json()) as { state: string }).state,
            ).toBe("closed");

            const draftStatus = await guest.get(`/api/event-signup/${draftId}`);
            expect(draftStatus.status()).toBe(404);

            expect(
                (await registrationsForEvent(coach, disabledId)).totalDocs,
            ).toBe(0);
            expect(
                (await registrationsForEvent(coach, closedId)).totalDocs,
            ).toBe(0);
        } finally {
            for (const id of eventIds) await deleteEvent(coach, id);
            await coach.dispose();
            await guest.dispose();
        }
    });

    test("public REST exposes no registrations or guest data", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const guest = await openContext(playwright, baseURL);
        const publicContext = await playwright.request.newContext({ baseURL });
        let eventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            eventId = await createEvent(coach, { startsAt: future() });
            const email = `prive-${unique()}@example.test`;
            const signup = await signupGuest(guest, eventId, {
                firstName: "Geheimegast",
                lastName: "Verborgen",
                email,
                phone: "0611112222",
            });
            expect(signup.status()).toBe(200);

            const eventsRes = await publicContext.get(
                "/api/events?depth=2&limit=100",
            );
            expect(eventsRes.status()).toBe(200);
            const eventsText = await eventsRes.text();
            expect(eventsText).not.toContain(email);
            expect(eventsText).not.toContain("Geheimegast");
            expect(eventsText).not.toContain("0611112222");

            const eventsBody = JSON.parse(eventsText) as {
                docs: Array<{
                    id: number;
                    registrations?: { docs?: unknown[] };
                }>;
            };
            const event = eventsBody.docs.find((doc) => doc.id === eventId);
            expect(event).toBeTruthy();
            expect(event?.registrations?.docs ?? []).toEqual([]);

            const registrationsRes = await publicContext.get(
                "/api/event-registrations",
            );
            expect(registrationsRes.ok()).toBeFalsy();
            expect(await registrationsRes.text()).not.toContain(email);
        } finally {
            if (eventId !== undefined) await deleteEvent(coach, eventId);
            await coach.dispose();
            await guest.dispose();
            await publicContext.dispose();
        }
    });

    test("anonymizing wipes guests of an event of 91 days ago and leaves one of 89 days ago", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL);
        const admin = await openContext(playwright, baseURL);
        const anonymous = await playwright.request.newContext({ baseURL });
        let oldEventId: number | undefined;
        let draftOldEventId: number | undefined;
        let recentEventId: number | undefined;

        try {
            await loginViaApi(coach, USERS.coach.email);
            await loginViaApi(admin, USERS.admin.email);
            oldEventId = await createEvent(coach, {
                startsAt: new Date(Date.now() - 91 * DAY * 1000).toISOString(),
                endsAt: null,
                signupEnabled: false,
            });
            draftOldEventId = await createEvent(
                coach,
                {
                    startsAt: new Date(
                        Date.now() - 91 * DAY * 1000,
                    ).toISOString(),
                    endsAt: null,
                    signupEnabled: false,
                },
                { draft: true },
            );
            recentEventId = await createEvent(coach, {
                startsAt: new Date(Date.now() - 89 * DAY * 1000).toISOString(),
                endsAt: null,
                signupEnabled: false,
            });

            const createRegistration = async (
                eventId: number,
                suffix: string,
            ) => {
                const email = `anon-${suffix}-${unique()}@example.test`;
                const res = await coach.post("/api/event-registrations", {
                    data: {
                        event: eventId,
                        guestFirstName: `Gast${suffix}`,
                        guestLastName: "Anoniem",
                        guestEmail: email,
                        guestPhone: "0699998888",
                        status: "registered",
                    },
                });
                expect(res.status(), "POST event-registration").toBe(201);
                const body = (await res.json()) as {
                    doc: { id: number; createdAt: string };
                };

                return { ...body.doc, email };
            };

            const oldRegistration = await createRegistration(oldEventId, "Oud");
            const draftOldRegistration = await createRegistration(
                draftOldEventId,
                "Concept",
            );
            const recentRegistration = await createRegistration(
                recentEventId,
                "Nieuw",
            );

            const unauthorized = await anonymous.post(
                "/api/anonymize-event-guests",
            );
            expect(unauthorized.status()).toBe(401);

            const anonymize = await admin.post("/api/anonymize-event-guests");
            expect(anonymize.status()).toBe(200);
            const result = (await anonymize.json()) as {
                ok: boolean;
                anonymized: number;
            };
            expect(result.ok).toBe(true);
            expect(result.anonymized).toBeGreaterThanOrEqual(1);

            const oldRes = await coach.get(
                `/api/event-registrations/${oldRegistration.id}`,
            );
            expect(oldRes.ok()).toBeTruthy();
            const oldDoc = (await oldRes.json()) as {
                guestFirstName: string | null;
                guestLastName: string | null;
                guestEmail: string | null;
                guestPhone: string | null;
                anonymizedAt: string | null;
                status: string;
                createdAt: string;
            };
            expect(oldDoc.guestFirstName).toBe("Gast");
            expect(oldDoc.guestLastName).toBeNull();
            expect(oldDoc.guestEmail).toBeNull();
            expect(oldDoc.guestPhone).toBeNull();
            expect(oldDoc.anonymizedAt).toBeTruthy();
            expect(oldDoc.status).toBe("registered");
            expect(oldDoc.createdAt).toBe(oldRegistration.createdAt);

            const draftOldRes = await coach.get(
                `/api/event-registrations/${draftOldRegistration.id}`,
            );
            expect(draftOldRes.ok()).toBeTruthy();
            const draftOldDoc = (await draftOldRes.json()) as {
                guestFirstName: string | null;
                guestEmail: string | null;
                anonymizedAt: string | null;
            };
            expect(draftOldDoc.guestFirstName).toBe("Gast");
            expect(draftOldDoc.guestEmail).toBeNull();
            expect(draftOldDoc.anonymizedAt).toBeTruthy();

            const recentRes = await coach.get(
                `/api/event-registrations/${recentRegistration.id}`,
            );
            expect(recentRes.ok()).toBeTruthy();
            const recentDoc = (await recentRes.json()) as {
                guestFirstName: string | null;
                guestEmail: string | null;
                anonymizedAt: string | null;
            };
            expect(recentDoc.guestFirstName).toBe("GastNieuw");
            expect(recentDoc.guestEmail).toBe(
                recentRegistration.email.toLowerCase(),
            );
            expect(recentDoc.anonymizedAt).toBeNull();
        } finally {
            if (oldEventId !== undefined) await deleteEvent(coach, oldEventId);
            if (draftOldEventId !== undefined) {
                await deleteEvent(coach, draftOldEventId);
            }
            if (recentEventId !== undefined) {
                await deleteEvent(coach, recentEventId);
            }
            await coach.dispose();
            await admin.dispose();
            await anonymous.dispose();
        }
    });
});

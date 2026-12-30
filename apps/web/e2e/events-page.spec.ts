import {
    expect,
    test,
    type APIRequestContext,
    type Page,
} from "@playwright/test";

import { E2E_PASSWORD, USERS, loginViaApi } from "./fixtures";
import { createEnrollment, createLesson, openContext } from "./lessonHelpers";
import { partsInTimeZone } from "../src/utilities/creditPeriod";

type IdDoc = { id: number };
type ListBody<T> = { docs: T[] };
type EventRegistrationDoc = {
    id: number;
    user: number;
    status: string;
    waitlistNotifiedAt?: string | null;
};
type MarkerWindow = Window & { eventsPageMarker?: number };
type EventStatus = "scheduled" | "rescheduled" | "cancelled";
type AddressInput = {
    streetAddress?: string;
    postalCode?: string;
    addressLocality?: string;
};

type Resources = {
    lessonIds: number[];
    enrollmentIds: number[];
    programIds: number[];
    programEnrollmentIds: number[];
    eventIds: number[];
    eventRegistrationIds: number[];
    mediaIds: number[];
    userIds: number[];
};

const ONE_PIXEL_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
);

const uniqueToken = () =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const escapeRegExp = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const lexicalParagraph = (text: string) => ({
    root: {
        type: "root",
        children: [
            {
                type: "paragraph",
                version: 1,
                direction: "ltr",
                format: "",
                indent: 0,
                textFormat: 0,
                children: [
                    {
                        type: "text",
                        detail: 0,
                        format: 0,
                        mode: "normal",
                        style: "",
                        text,
                        version: 1,
                    },
                ],
            },
        ],
        direction: "ltr",
        format: "",
        indent: 0,
        version: 1,
    },
});

/** A local date and time in the gym's time zone, `offsetDays` from today. */
const amsterdamTime = (offsetDays: number, hour: number, minute: number) => {
    const today = partsInTimeZone(new Date());
    const desired = Date.UTC(
        today.year,
        today.month - 1,
        today.day + offsetDays,
        hour,
        minute,
    );
    let guess = new Date(desired);

    // Two passes: the offset can differ around daylight saving time.
    for (let pass = 0; pass < 2; pass++) {
        const parts = partsInTimeZone(guess);
        const represented = Date.UTC(
            parts.year,
            parts.month - 1,
            parts.day,
            parts.hour,
            parts.minute,
        );

        guess = new Date(guess.getTime() + desired - represented);
    }

    return guess;
};

const timeFormat = new Intl.DateTimeFormat("nl-NL", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Europe/Amsterdam",
});
const dayMonthFormat = new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
});
const weekdayDayMonthFormat = new Intl.DateTimeFormat("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
});

const formatTime = (date: Date) => timeFormat.format(date);
const formatDayMonth = (date: Date) => dayMonthFormat.format(date);
const formatWeekdayDayMonth = (date: Date) =>
    weekdayDayMonthFormat.format(date);
const formatDateTimeLine = (date: Date) =>
    `${formatWeekdayDayMonth(date)} · ${formatTime(date)}`;

const region = (page: Page, name: string) =>
    page.getByRole("region", { name, exact: true });

const detailAction = (page: Page) => page.locator("[data-detail-action]");

const eventListItem = (page: Page, title: string) =>
    region(page, "Komende events")
        .getByRole("listitem")
        .filter({ hasText: title });

test.describe("Events and programs page", () => {
    let admin: APIRequestContext;
    let coach: APIRequestContext;
    let resources: Resources;

    test.beforeEach(async ({ playwright, baseURL }) => {
        resources = {
            lessonIds: [],
            enrollmentIds: [],
            programIds: [],
            programEnrollmentIds: [],
            eventIds: [],
            eventRegistrationIds: [],
            mediaIds: [],
            userIds: [],
        };
        admin = await openContext(playwright, baseURL);
        coach = await openContext(playwright, baseURL);
        await loginViaApi(admin, USERS.admin.email);
        await loginViaApi(coach, USERS.coach.email);
    });

    test.afterEach(async () => {
        const remove = async (context: APIRequestContext, path: string) => {
            const res = await context.delete(path);

            if (res.status() === 404) return;
            expect(res.ok(), `DELETE ${path} -> ${res.status()}`).toBeTruthy();
        };
        const listIds = async (context: APIRequestContext, path: string) => {
            const res = await context.get(path);

            expect(res.ok(), `GET ${path}`).toBeTruthy();
            const { docs } = (await res.json()) as ListBody<IdDoc>;

            return docs.map((doc) => doc.id);
        };

        try {
            for (const lessonId of resources.lessonIds) {
                await remove(
                    coach,
                    `/api/lesson-exercise-tracking?where[lesson][equals]=${lessonId}&limit=200`,
                );
            }
            for (const enrollmentId of resources.enrollmentIds) {
                await remove(coach, `/api/lesson-enrollments/${enrollmentId}`);
            }
            for (const lessonId of resources.lessonIds) {
                for (const id of await listIds(
                    coach,
                    `/api/lesson-enrollments?where[lesson][equals]=${lessonId}&limit=200&depth=0`,
                )) {
                    await remove(coach, `/api/lesson-enrollments/${id}`);
                }
            }
            for (const programEnrollmentId of resources.programEnrollmentIds) {
                await remove(
                    coach,
                    `/api/program-enrollments/${programEnrollmentId}`,
                );
            }
            for (const registrationId of resources.eventRegistrationIds) {
                await remove(
                    coach,
                    `/api/event-registrations/${registrationId}`,
                );
            }
            for (const lessonId of resources.lessonIds) {
                await remove(coach, `/api/lessons/${lessonId}`);
            }
            for (const programId of resources.programIds) {
                for (const id of await listIds(
                    coach,
                    `/api/program-enrollments?where[program][equals]=${programId}&limit=200&depth=0`,
                )) {
                    await remove(coach, `/api/program-enrollments/${id}`);
                }
                await remove(coach, `/api/programs/${programId}`);
            }
            for (const eventId of resources.eventIds) {
                for (const id of await listIds(
                    coach,
                    `/api/event-registrations?where[event][equals]=${eventId}&limit=200&depth=0`,
                )) {
                    await remove(coach, `/api/event-registrations/${id}`);
                }
                await remove(coach, `/api/events/${eventId}`);
            }
            for (const mediaId of resources.mediaIds) {
                await remove(admin, `/api/media/${mediaId}`);
            }
            for (const userId of resources.userIds) {
                await remove(admin, `/api/users/${userId}`);
            }
        } finally {
            await admin.dispose();
            await coach.dispose();
        }
    });

    const postId = async (
        context: APIRequestContext,
        path: string,
        data: Record<string, unknown>,
    ): Promise<number> => {
        const res = await context.post(path, { data });

        expect(res.status(), `POST ${path}`).toBe(201);

        return ((await res.json()) as { doc: IdDoc }).doc.id;
    };

    const createFreshUser = async (
        firstName: string,
        roles: string[] = ["user"],
    ) => {
        const email = `events-${uniqueToken()}@example.test`;
        const id = await postId(admin, "/api/users", {
            email,
            password: E2E_PASSWORD,
            firstName,
            lastName: "Events",
            roles,
            status: "active",
            language: "nl",
        });

        resources.userIds.push(id);

        return { id, email, firstName };
    };

    const uploadMedia = async (alt: string): Promise<number> => {
        const res = await admin.post("/api/media", {
            multipart: {
                _payload: JSON.stringify({ alt }),
                file: {
                    name: `events-${uniqueToken()}.png`,
                    mimeType: "image/png",
                    buffer: ONE_PIXEL_PNG,
                },
            },
        });

        expect(res.status(), "POST /api/media").toBe(201);
        const id = ((await res.json()) as { doc: IdDoc }).doc.id;

        resources.mediaIds.push(id);

        return id;
    };

    const makeEvent = async ({
        title,
        startsAt,
        endsAt,
        location,
        address,
        description,
        content,
        capacity,
        signupEnabled = true,
        signupOpenAt,
        signupCloseAt,
        eventStatus,
        previousStartsAt,
        draft = false,
    }: {
        title: string;
        startsAt: Date;
        endsAt?: Date;
        location?: string;
        address?: AddressInput;
        description?: string;
        content?: Record<string, unknown>;
        capacity?: number;
        signupEnabled?: boolean;
        signupOpenAt?: Date;
        signupCloseAt?: Date;
        eventStatus?: EventStatus;
        previousStartsAt?: Date;
        draft?: boolean;
    }): Promise<number> => {
        const data: Record<string, unknown> = {
            title,
            eventType: "special",
            startsAt: startsAt.toISOString(),
            signupEnabled,
        };

        if (!draft) data._status = "published";
        if (endsAt !== undefined) data.endsAt = endsAt.toISOString();
        if (location !== undefined) data.location = location;
        if (address !== undefined) data.address = address;
        if (description !== undefined) data.description = description;
        if (content !== undefined) data.content = content;
        if (capacity !== undefined) data.capacity = capacity;
        if (signupOpenAt !== undefined) {
            data.signupOpenAt = signupOpenAt.toISOString();
        }
        if (signupCloseAt !== undefined) {
            data.signupCloseAt = signupCloseAt.toISOString();
        }
        if (eventStatus !== undefined) data.eventStatus = eventStatus;
        if (previousStartsAt !== undefined) {
            data.previousStartsAt = previousStartsAt.toISOString();
        }

        const id = await postId(
            coach,
            `/api/events${draft ? "?draft=true" : ""}`,
            data,
        );

        resources.eventIds.push(id);

        return id;
    };

    const makeRegistration = async (
        eventId: number,
        userId: number,
        status: string,
    ): Promise<number> => {
        const id = await postId(coach, "/api/event-registrations", {
            event: eventId,
            user: userId,
            status,
        });

        resources.eventRegistrationIds.push(id);

        return id;
    };

    const registrationFor = async (
        eventId: number,
        userId: number,
    ): Promise<EventRegistrationDoc | undefined> => {
        const res = await coach.get(
            `/api/event-registrations?where[event][equals]=${eventId}&limit=100&depth=0`,
        );

        expect(res.ok(), `GET registrations of event ${eventId}`).toBeTruthy();
        const { docs } = (await res.json()) as ListBody<EventRegistrationDoc>;

        return docs.find((doc) => doc.user === userId);
    };

    const registrationStatusFor = async (eventId: number, userId: number) =>
        (await registrationFor(eventId, userId))?.status;

    const makeProgram = async ({
        title,
        startDate,
        endDate,
        description,
        finalEvent,
    }: {
        title: string;
        startDate: Date;
        endDate: Date;
        description: string;
        finalEvent?: number;
    }): Promise<number> => {
        const mediaId = await uploadMedia(`Banner ${title}`);
        const data: Record<string, unknown> = {
            title,
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            bannerImage: mediaId,
            description: lexicalParagraph(description),
        };

        if (finalEvent !== undefined) data.finalEvent = finalEvent;

        const id = await postId(coach, "/api/programs", data);

        resources.programIds.push(id);

        return id;
    };

    const enrollInProgram = async (userId: number, programId: number) => {
        const id = await postId(coach, "/api/program-enrollments", {
            user: userId,
            program: programId,
            status: "active",
        });

        resources.programEnrollmentIds.push(id);

        return id;
    };

    const makeLesson = async (
        startDate: Date,
        title: string,
        data: Record<string, unknown> = {},
    ): Promise<number> => {
        const id = await createLesson(coach, startDate, {
            title,
            spots: 10,
            ...data,
        });

        resources.lessonIds.push(id);

        return id;
    };

    const makeEnrollment = async (
        userId: number,
        lessonId: number,
        status: string,
    ): Promise<number> => {
        const id = await createEnrollment(coach, userId, lessonId, status);

        resources.enrollmentIds.push(id);

        return id;
    };

    const expectNoHorizontalOverflow = async (page: Page) => {
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        document.documentElement.scrollWidth <=
                        window.innerWidth,
                ),
            )
            .toBe(true);
    };

    test("the events list puts the member's own events first and hides drafts and past events", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const openTitle = `E2E open event ${token}`;
        const ownTitle = `E2E eigen event ${token}`;
        const cancelledTitle = `E2E geannuleerd event ${token}`;
        const draftTitle = `E2E concept event ${token}`;
        const pastTitle = `E2E voorbij event ${token}`;
        const openId = await makeEvent({
            title: openTitle,
            startsAt: amsterdamTime(2, 18, 0),
            capacity: 5,
        });
        const ownId = await makeEvent({
            title: ownTitle,
            startsAt: amsterdamTime(10, 18, 0),
            capacity: 5,
        });
        const cancelledId = await makeEvent({
            title: cancelledTitle,
            startsAt: amsterdamTime(4, 18, 0),
            eventStatus: "cancelled",
        });

        await makeRegistration(ownId, member.id, "registered");
        await makeRegistration(cancelledId, member.id, "registered");
        await makeEvent({
            title: draftTitle,
            startsAt: amsterdamTime(3, 18, 0),
            draft: true,
        });
        await makeEvent({
            title: pastTitle,
            startsAt: amsterdamTime(-2, 18, 0),
            capacity: 5,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/events");

        await expect(
            page.getByRole("heading", {
                level: 1,
                name: "Events",
                exact: true,
            }),
        ).toBeVisible();
        const upcoming = region(page, "Komende events");

        await expect(upcoming).toBeVisible();
        const ownItem = eventListItem(page, ownTitle);

        await expect(
            ownItem.getByRole("heading", {
                level: 3,
                name: ownTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            ownItem.getByRole("link", { name: ownTitle, exact: true }),
        ).toHaveAttribute("href", `/dashboard/events/${ownId}`);
        await expect(
            ownItem.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();

        const cancelledItem = eventListItem(page, cancelledTitle);

        await expect(
            cancelledItem.getByText("Geannuleerd", { exact: true }),
        ).toBeVisible();

        const openItem = eventListItem(page, openTitle);

        await expect(
            openItem.getByRole("button", {
                name: `Inschrijven: ${openTitle}`,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            openItem.getByRole("link", { name: openTitle, exact: true }),
        ).toHaveAttribute("href", `/dashboard/events/${openId}`);

        const order = await upcoming
            .getByRole("listitem")
            .evaluateAll(
                (items, titles) =>
                    (titles as string[]).map((title) =>
                        items.findIndex((item) =>
                            (item.textContent ?? "").includes(title),
                        ),
                    ),
                [ownTitle, cancelledTitle, openTitle],
            );

        expect(order[0]).toBeGreaterThanOrEqual(0);
        expect(order[1]).toBeGreaterThanOrEqual(0);
        expect(order[2]).toBeGreaterThanOrEqual(0);
        expect(order[0]).toBeLessThan(order[2]);
        expect(order[1]).toBeLessThan(order[2]);

        await expect(upcoming.getByText(draftTitle)).toHaveCount(0);
        await expect(upcoming.getByText(pastTitle)).toHaveCount(0);
        await expect(page.getByText(draftTitle)).toHaveCount(0);
        await expect(page.getByText(pastTitle)).toHaveCount(0);
    });

    test("signing up from a list card shows Ingeschreven and registers the member", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const title = `E2E inschrijven event ${token}`;
        const eventId = await makeEvent({
            title,
            startsAt: amsterdamTime(3, 19, 0),
            capacity: 5,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/events");

        const item = eventListItem(page, title);

        await expect(
            item.getByRole("heading", {
                level: 3,
                name: title,
                exact: true,
            }),
        ).toBeVisible();
        await item
            .getByRole("button", {
                name: `Inschrijven: ${title}`,
                exact: true,
            })
            .click();
        await expect(
            item.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect(
            item.getByRole("button", { name: `Inschrijven: ${title}` }),
        ).toHaveCount(0);
        await expect
            .poll(() => registrationStatusFor(eventId, member.id))
            .toBe("registered");
    });

    test("the event detail signs up, keeps the registration on Terug and cancels on Meld me af without a reload", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const title = `E2E detail event ${token}`;
        const startsAt = amsterdamTime(6, 10, 0);
        const eventId = await makeEvent({
            title,
            startsAt,
            capacity: 5,
        });

        await loginViaApi(page.request, member.email);
        await page.goto(`/dashboard/events/${eventId}`);

        await expect(
            page
                .locator("main")
                .getByRole("link", { name: "Events", exact: true }),
        ).toHaveAttribute("href", "/dashboard/events");
        await expect(
            page.getByRole("heading", { level: 1, name: title, exact: true }),
        ).toBeVisible();
        await expect(
            page.getByText(formatDateTimeLine(startsAt), { exact: true }),
        ).toBeVisible();

        const action = detailAction(page);

        await expect(
            action.getByRole("button", { name: "Inschrijven", exact: true }),
        ).toBeVisible();
        await expect(action).toContainText("Meedoen kost geen credit.");
        await page.evaluate(() => {
            (window as MarkerWindow).eventsPageMarker = 1;
        });
        await action
            .getByRole("button", { name: "Inschrijven", exact: true })
            .click();
        await expect(
            action.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect(action).toContainText(
            "Afmelden kan tot het evenement begint.",
        );
        await expect(
            action.getByRole("button", { name: "Afmelden", exact: true }),
        ).toBeVisible();
        expect(
            await page.evaluate(
                () => (window as MarkerWindow).eventsPageMarker,
            ),
        ).toBe(1);
        await expect
            .poll(() => registrationStatusFor(eventId, member.id))
            .toBe("registered");

        await action
            .getByRole("button", { name: "Afmelden", exact: true })
            .click();
        const dialog = page.getByRole("dialog");

        await expect(dialog).toBeVisible();
        await expect(
            dialog.getByRole("heading", {
                name: "Afmelden voor dit evenement?",
                exact: true,
            }),
        ).toBeVisible();
        await expect(dialog).toContainText(
            `${title}, ${formatWeekdayDayMonth(startsAt)} om ${formatTime(startsAt)}.`,
        );
        await expect(
            dialog.getByRole("button", { name: "Terug", exact: true }),
        ).toBeVisible();
        await expect(
            dialog.getByRole("button", { name: "Meld me af", exact: true }),
        ).toBeVisible();
        await dialog
            .getByRole("button", { name: "Terug", exact: true })
            .click();
        await expect(dialog).toBeHidden();
        await expect(
            action.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        expect(await registrationStatusFor(eventId, member.id)).toBe(
            "registered",
        );

        await action
            .getByRole("button", { name: "Afmelden", exact: true })
            .click();
        await expect(dialog).toBeVisible();
        await dialog
            .getByRole("button", { name: "Meld me af", exact: true })
            .click();
        await expect(dialog).toBeHidden();
        await expect(
            action.getByText("Ingeschreven", { exact: true }),
        ).toHaveCount(0);
        await expect(
            action.getByRole("button", { name: "Inschrijven", exact: true }),
        ).toBeVisible();
        await expect(action).toContainText("Meedoen kost geen credit.");
        expect(
            await page.evaluate(
                () => (window as MarkerWindow).eventsPageMarker,
            ),
        ).toBe(1);
        await expect
            .poll(() => registrationStatusFor(eventId, member.id))
            .toBe("cancelled");
    });

    test("the event detail waitlist can be left, joined again and confirmed from an offer", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const other = await createFreshUser(`Ander${token}`);
        const title = `E2E vol event ${token}`;
        const eventId = await makeEvent({
            title,
            startsAt: amsterdamTime(5, 10, 0),
            capacity: 1,
        });
        const otherRegistrationId = await makeRegistration(
            eventId,
            other.id,
            "registered",
        );

        await loginViaApi(page.request, member.email);
        await page.goto(`/dashboard/events/${eventId}`);
        await expect(
            page.getByRole("heading", { level: 1, name: title, exact: true }),
        ).toBeVisible();

        const action = detailAction(page);

        await expect(
            action.getByRole("button", {
                name: "Op wachtlijst",
                exact: true,
            }),
        ).toBeVisible();
        await expect(action).toContainText(
            "Vol. Je krijgt bericht zodra er een plek vrij is.",
        );
        await action
            .getByRole("button", { name: "Op wachtlijst", exact: true })
            .click();
        await expect(
            action.getByText("Wachtlijst · 1e", { exact: true }),
        ).toBeVisible();
        await expect(action).toContainText(
            "Je krijgt bericht zodra er een plek vrij is.",
        );
        await expect(
            action.getByRole("button", {
                name: "Van de wachtlijst af",
                exact: true,
            }),
        ).toBeVisible();
        await expect
            .poll(() => registrationStatusFor(eventId, member.id))
            .toBe("waitlist");

        await action
            .getByRole("button", {
                name: "Van de wachtlijst af",
                exact: true,
            })
            .click();
        await expect(
            action.getByRole("button", {
                name: "Op wachtlijst",
                exact: true,
            }),
        ).toBeVisible();
        await expect
            .poll(() => registrationStatusFor(eventId, member.id))
            .toBe("cancelled");

        await action
            .getByRole("button", { name: "Op wachtlijst", exact: true })
            .click();
        await expect(
            action.getByText("Wachtlijst · 1e", { exact: true }),
        ).toBeVisible();

        const cancelOther = await coach.patch(
            `/api/event-registrations/${otherRegistrationId}`,
            { data: { status: "cancelled" } },
        );

        expect(cancelOther.ok(), "PATCH other registration").toBeTruthy();
        await page.reload();
        await expect(
            action.getByRole("button", {
                name: "Bevestig plek",
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            action.getByRole("button", {
                name: "Laat plek gaan",
                exact: true,
            }),
        ).toBeVisible();
        await expect(action).toContainText("De plek is voor jou gereserveerd.");
        await action
            .getByRole("button", { name: "Bevestig plek", exact: true })
            .click();
        await expect(
            action.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect
            .poll(() => registrationStatusFor(eventId, member.id))
            .toBe("registered");
    });

    test("the event detail shows its facts, content and fallback place", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const other = await createFreshUser(`Ander${token}`);
        const title = `E2E feiten event ${token}`;
        const description = `Beschrijving van het event ${token}`;
        const contentText = `Inhoud van het event ${token}`;
        const location = `Sporthal ${token}`;
        const street = `Kerkstraat ${token}`;
        const postalCode = "9711 AB";
        const locality = "Groningen";
        const startsAt = amsterdamTime(5, 10, 0);
        const endsAt = amsterdamTime(5, 13, 0);
        const signupCloseAt = amsterdamTime(3, 17, 0);
        const eventId = await makeEvent({
            title,
            startsAt,
            endsAt,
            location,
            address: {
                streetAddress: street,
                postalCode,
                addressLocality: locality,
            },
            description,
            content: lexicalParagraph(contentText),
            capacity: 5,
            signupCloseAt,
        });

        await makeRegistration(eventId, other.id, "registered");
        await loginViaApi(page.request, member.email);
        await page.goto(`/dashboard/events/${eventId}`);

        await expect(
            page.getByRole("heading", { level: 1, name: title, exact: true }),
        ).toBeVisible();
        await expect(
            page.getByText(formatDateTimeLine(startsAt), { exact: true }),
        ).toBeVisible();
        await expect(
            page.getByText(description, { exact: true }),
        ).toBeVisible();

        const facts = page.locator("dl");

        for (const text of [
            "Plaats",
            location,
            street,
            postalCode,
            locality,
            "Einde",
            formatTime(endsAt),
            "Plekken",
            "4 van 5 vrij",
            "Inschrijven kan tot",
            formatDayMonth(signupCloseAt),
        ]) {
            await expect(facts).toContainText(text);
        }
        await expect(
            page.getByText("Over dit evenement", { exact: true }),
        ).toBeVisible();
        await expect(
            page.getByText(contentText, { exact: true }),
        ).toBeVisible();

        const bareTitle = `E2E zonder plek ${token}`;
        const bareId = await makeEvent({
            title: bareTitle,
            startsAt: amsterdamTime(6, 10, 0),
        });

        await page.goto(`/dashboard/events/${bareId}`);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: bareTitle,
                exact: true,
            }),
        ).toBeVisible();

        const bareFacts = page.locator("dl");

        await expect(
            bareFacts.getByText("Plaats", { exact: true }),
        ).toBeVisible();
        expect(await bareFacts.innerText()).toMatch(/Plaats\s+\S/);
        await expect(
            page.getByText("Over dit evenement", { exact: true }),
        ).toHaveCount(0);
    });

    test("moved and cancelled events show their notices", async ({ page }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const movedTitle = `E2E verplaatst event ${token}`;
        const startsAt = amsterdamTime(10, 10, 0);
        const previousStartsAt = amsterdamTime(7, 9, 0);
        const movedId = await makeEvent({
            title: movedTitle,
            startsAt,
            previousStartsAt,
            eventStatus: "rescheduled",
            capacity: 5,
        });

        await makeRegistration(movedId, member.id, "registered");

        const cancelledTitle = `E2E afgelast event ${token}`;
        const cancelledId = await makeEvent({
            title: cancelledTitle,
            startsAt: amsterdamTime(5, 18, 0),
            eventStatus: "cancelled",
            capacity: 5,
        });

        await loginViaApi(page.request, member.email);
        await page.goto(`/dashboard/events/${movedId}`);

        await expect(
            page.getByRole("heading", {
                level: 1,
                name: movedTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByText(
                `Dit evenement is verplaatst naar ${formatWeekdayDayMonth(startsAt)}.`,
                { exact: true },
            ),
        ).toBeVisible();
        await expect(
            page.getByText(
                `Eerst stond het gepland op ${formatWeekdayDayMonth(previousStartsAt)} om ${formatTime(previousStartsAt)}.`,
                { exact: true },
            ),
        ).toBeVisible();
        const movedAction = detailAction(page);

        await expect(
            movedAction.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect(
            movedAction.getByRole("button", { name: "Afmelden", exact: true }),
        ).toBeVisible();

        await page.goto(`/dashboard/events/${cancelledId}`);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: cancelledTitle,
                exact: true,
            }),
        ).toBeVisible();
        const cancelledAction = detailAction(page);

        await expect(cancelledAction).toContainText(
            "Dit evenement gaat niet door.",
        );
        await expect(cancelledAction.getByRole("button")).toHaveCount(0);
    });

    test("sign-up that is not open yet, closed or disabled shows its message without sign-up", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const opensAt = amsterdamTime(3, 9, 0);
        const notOpenTitle = `E2E nog niet open ${token}`;
        const notOpenId = await makeEvent({
            title: notOpenTitle,
            startsAt: amsterdamTime(10, 10, 0),
            signupOpenAt: opensAt,
            capacity: 5,
        });
        const closedTitle = `E2E gesloten ${token}`;
        const closedId = await makeEvent({
            title: closedTitle,
            startsAt: amsterdamTime(8, 18, 0),
            signupCloseAt: amsterdamTime(-1, 12, 0),
            capacity: 5,
        });
        const disabledTitle = `E2E uitgeschakeld ${token}`;
        const disabledId = await makeEvent({
            title: disabledTitle,
            startsAt: amsterdamTime(8, 18, 0),
            signupEnabled: false,
        });

        await loginViaApi(page.request, member.email);
        await page.goto(`/dashboard/events/${notOpenId}`);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: notOpenTitle,
                exact: true,
            }),
        ).toBeVisible();
        const notOpenAction = detailAction(page);

        await expect(notOpenAction).toContainText(
            `Inschrijven kan vanaf ${formatDayMonth(opensAt)} om ${formatTime(opensAt)}.`,
        );
        await expect(notOpenAction.getByRole("button")).toHaveCount(0);

        await page.goto(`/dashboard/events/${closedId}`);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: closedTitle,
                exact: true,
            }),
        ).toBeVisible();
        const closedAction = detailAction(page);

        await expect(closedAction).toContainText("Inschrijving gesloten.");
        await expect(closedAction.getByRole("button")).toHaveCount(0);

        await page.goto(`/dashboard/events/${disabledId}`);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: disabledTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(detailAction(page)).toHaveCount(0);
    });

    test("unknown, malformed and unpublished events and unknown programs give a 404", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const draftTitle = `E2E concept event ${token}`;
        const draftId = await makeEvent({
            title: draftTitle,
            startsAt: amsterdamTime(3, 18, 0),
            draft: true,
        });

        await loginViaApi(page.request, member.email);

        for (const id of ["999999999", "abc"]) {
            const response = await page.goto(`/dashboard/events/${id}`);

            expect(response?.status(), `GET /dashboard/events/${id}`).toBe(404);
        }

        const draftResponse = await page.goto(`/dashboard/events/${draftId}`);

        expect(
            draftResponse?.status(),
            `GET /dashboard/events/${draftId}`,
        ).toBe(404);

        for (const id of ["999999999", "abc"]) {
            const response = await page.goto(
                `/dashboard/events/programma/${id}`,
            );

            expect(
                response?.status(),
                `GET /dashboard/events/programma/${id}`,
            ).toBe(404);
        }
    });

    test("the programs list shows the member's own program and an upcoming one, and the final event lives in the program detail", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const ownTitle = `E2E eigen programma ${token}`;
        const upcomingTitle = `E2E komend programma ${token}`;
        const finalEventTitle = `E2E eindevent ${token}`;
        const ownDescription = `Programma-uitleg ${token}`;
        const upcomingDescription = `Komende-programma-uitleg ${token}`;
        const finalEventId = await makeEvent({
            title: finalEventTitle,
            startsAt: amsterdamTime(20, 18, 0),
            capacity: 10,
        });
        const ownProgramId = await makeProgram({
            title: ownTitle,
            startDate: amsterdamTime(-8, 12, 0),
            endDate: amsterdamTime(69, 12, 0),
            description: ownDescription,
            finalEvent: finalEventId,
        });
        const upcomingStart = amsterdamTime(10, 12, 0);
        const upcomingProgramId = await makeProgram({
            title: upcomingTitle,
            startDate: upcomingStart,
            endDate: amsterdamTime(37, 12, 0),
            description: upcomingDescription,
        });
        const pastLessonId = await makeLesson(
            amsterdamTime(-2, 18, 0),
            `E2E les een ${token}`,
            { program: ownProgramId },
        );

        await makeLesson(amsterdamTime(-1, 18, 0), `E2E les twee ${token}`, {
            program: ownProgramId,
        });
        await makeEnrollment(member.id, pastLessonId, "assigned");
        await enrollInProgram(member.id, ownProgramId);

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/events");

        const programs = region(page, "Programma's");

        await expect(programs).toBeVisible();
        const ownProgram = programs.getByRole("region", {
            name: ownTitle,
            exact: true,
        });

        await expect(ownProgram).toBeVisible();
        await expect(
            ownProgram.getByText("Jouw programma", { exact: true }),
        ).toBeVisible();
        await expect(
            ownProgram.getByRole("heading", {
                level: 3,
                name: ownTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            ownProgram.getByRole("link", { name: /^Bekijk programma/ }),
        ).toHaveAttribute(
            "href",
            `/dashboard/events/programma/${ownProgramId}`,
        );

        const upcomingProgram = programs.getByRole("region", {
            name: upcomingTitle,
            exact: true,
        });

        await expect(upcomingProgram).toBeVisible();
        await expect(
            upcomingProgram.getByRole("heading", {
                level: 3,
                name: upcomingTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            upcomingProgram.getByText(
                `Start ${formatDayMonth(upcomingStart)}`,
                { exact: true },
            ),
        ).toBeVisible();
        await expect(
            upcomingProgram.getByRole("link", { name: /^Bekijk programma/ }),
        ).toHaveAttribute(
            "href",
            `/dashboard/events/programma/${upcomingProgramId}`,
        );

        const upcomingEvents = region(page, "Komende events");

        await expect(
            upcomingEvents.getByRole("heading", {
                level: 3,
                name: finalEventTitle,
                exact: true,
            }),
        ).toHaveCount(0);
        await expect(
            upcomingEvents.getByRole("link", {
                name: finalEventTitle,
                exact: true,
            }),
        ).toHaveCount(0);

        const response = await page.goto(
            `/dashboard/events/programma/${ownProgramId}`,
        );

        expect(response?.status()).toBe(200);
        await expect(
            page
                .locator("main")
                .getByRole("link", { name: "Events", exact: true }),
        ).toHaveAttribute("href", "/dashboard/events");
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: ownTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByText("Programma · 12 weken", { exact: true }),
        ).toBeVisible();
        await expect(
            page.getByText(ownDescription, { exact: true }),
        ).toBeVisible();

        const facts = page.locator("dl");

        for (const text of [
            "Data",
            "Duur",
            "12 weken",
            "Eindevent",
            "Lessen gevolgd",
            "1 van 2",
        ]) {
            await expect(facts).toContainText(text);
        }
        await expect(
            facts.getByRole("link", {
                name: new RegExp(escapeRegExp(finalEventTitle)),
            }),
        ).toHaveAttribute("href", `/dashboard/events/${finalEventId}`);

        const action = detailAction(page);

        await expect(
            action.getByText("Je doet mee", { exact: true }),
        ).toBeVisible();
        await expect(
            action.getByText("Week 2 van 12", { exact: true }),
        ).toBeVisible();
    });

    test("a member outside a program is asked to ask their coach", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const title = `E2E buiten programma ${token}`;
        const description = `Uitleg buiten programma ${token}`;
        const programId = await makeProgram({
            title,
            startDate: amsterdamTime(-8, 12, 0),
            endDate: amsterdamTime(69, 12, 0),
            description,
        });

        await loginViaApi(page.request, member.email);
        const response = await page.goto(
            `/dashboard/events/programma/${programId}`,
        );

        expect(response?.status()).toBe(200);
        await expect(
            page.getByRole("heading", { level: 1, name: title, exact: true }),
        ).toBeVisible();
        await expect(
            page.getByText(description, { exact: true }),
        ).toBeVisible();
        const action = detailAction(page);

        await expect(action).toContainText("Vraag je coach om mee te doen.");
        await expect(action).not.toContainText("Je doet mee");
    });

    test("a program's final event is only listed for a member who signed up for it outside the program", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const title = `E2E los eindevent ${token}`;
        const eventId = await makeEvent({
            title,
            startsAt: amsterdamTime(20, 18, 0),
            capacity: 10,
        });

        await makeProgram({
            title: `E2E andermans programma ${token}`,
            startDate: amsterdamTime(-8, 12, 0),
            endDate: amsterdamTime(69, 12, 0),
            description: `Uitleg ${token}`,
            finalEvent: eventId,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/events");
        await expect(region(page, "Komende events")).toBeVisible();
        await expect(page.getByText(title)).toHaveCount(0);

        await makeRegistration(eventId, member.id, "registered");
        await page.reload();
        await expect(
            eventListItem(page, title).getByText("Ingeschreven", {
                exact: true,
            }),
        ).toBeVisible();
    });

    test("another participant's first name never appears on the list or event detail page", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const other = await createFreshUser(`Geheim${token}`);
        const title = `E2E privacy event ${token}`;
        const eventId = await makeEvent({
            title,
            startsAt: amsterdamTime(4, 18, 0),
            capacity: 5,
        });

        await makeRegistration(eventId, other.id, "registered");
        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/events");

        await expect(
            eventListItem(page, title).getByRole("heading", {
                level: 3,
                name: title,
                exact: true,
            }),
        ).toBeVisible();
        expect(await page.content()).not.toContain(other.firstName);

        await page.goto(`/dashboard/events/${eventId}`);
        await expect(
            page.getByRole("heading", { level: 1, name: title, exact: true }),
        ).toBeVisible();
        expect(await page.content()).not.toContain(other.firstName);
    });

    test("the events list, event detail and program detail have no horizontal overflow at 360px", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const eventTitle = `E2E telefoon event met een lange titel voor de kaart ${token}`;
        const programTitle = `E2E telefoon programma met een lange titel voor de kaart ${token}`;
        const eventId = await makeEvent({
            title: eventTitle,
            startsAt: amsterdamTime(4, 18, 0),
            capacity: 5,
            description: `Een lange beschrijving voor de telefoontest ${token}`,
        });

        await makeRegistration(eventId, member.id, "registered");
        const programId = await makeProgram({
            title: programTitle,
            startDate: amsterdamTime(9, 12, 0),
            endDate: amsterdamTime(36, 12, 0),
            description: `Een lange programma-uitleg voor de telefoontest ${token}`,
        });

        await page.setViewportSize({ width: 360, height: 780 });
        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard/events");
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: "Events",
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByRole("heading", {
                level: 3,
                name: eventTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByRole("heading", {
                level: 3,
                name: programTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await page.goto(`/dashboard/events/${eventId}`);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: eventTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(detailAction(page)).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await page.goto(`/dashboard/events/programma/${programId}`);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: programTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(detailAction(page)).toBeVisible();
        await expectNoHorizontalOverflow(page);
    });
});

import {
    expect,
    test,
    type APIRequestContext,
    type Page,
} from "@playwright/test";

import { E2E_PASSWORD, USERS, greeting, loginViaApi } from "./fixtures";
import {
    createEnrollment,
    createLesson,
    enrollmentStatus,
    openContext,
} from "./lessonHelpers";
import { partsInTimeZone } from "../src/utilities/creditPeriod";

type IdDoc = { id: number };
type ListBody<T> = { docs: T[] };
type EnrollmentDoc = {
    id: number;
    user: number;
    status: string;
    waitlistNotifiedAt?: string | null;
};
type EventRegistrationDoc = {
    id: number;
    user: number;
    status: string;
    waitlistNotifiedAt?: string | null;
};
type MarkerWindow = Window & { overviewPageMarker?: number };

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

const lexicalDescription = {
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
                        text: "Een beschrijving voor de overzichtstest.",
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
};

const uniqueToken = () =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const escapeRegExp = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
const shortDateFormat = new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Amsterdam",
});
const dayMonthFormat = new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
});

const formatTime = (date: Date) => timeFormat.format(date);
const formatShortDate = (date: Date) => shortDateFormat.format(date);
const formatDayMonth = (date: Date) => dayMonthFormat.format(date);

const region = (page: Page, name: string) =>
    page.getByRole("region", { name, exact: true });

const waitlistNotice = (page: Page, title: string) =>
    page.locator("section").filter({
        has: page.getByRole("heading", {
            name: `Er is een plek vrij bij ${title}.`,
            exact: true,
        }),
    });

test.describe("Overzicht page", () => {
    let admin: APIRequestContext;
    let coach: APIRequestContext;
    let extraContexts: APIRequestContext[];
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
        extraContexts = [];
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
            for (const context of extraContexts) {
                await context.dispose();
            }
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
        const email = `overzicht-${uniqueToken()}@example.test`;
        const id = await postId(admin, "/api/users", {
            email,
            password: E2E_PASSWORD,
            firstName,
            lastName: "Overzicht",
            roles,
            status: "active",
            language: "nl",
        });

        resources.userIds.push(id);

        return { id, email, firstName };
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

    const makeEvent = async ({
        title,
        startsAt,
        capacity,
        signupEnabled = true,
    }: {
        title: string;
        startsAt: Date;
        capacity?: number;
        signupEnabled?: boolean;
    }): Promise<number> => {
        const data: Record<string, unknown> = {
            title,
            eventType: "special",
            startsAt: startsAt.toISOString(),
            location: "Testlocatie",
            signupEnabled,
            _status: "published",
        };

        if (capacity !== undefined) data.capacity = capacity;

        const id = await postId(coach, "/api/events", data);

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

    const uploadMedia = async (alt: string): Promise<number> => {
        const res = await admin.post("/api/media", {
            multipart: {
                _payload: JSON.stringify({ alt }),
                file: {
                    name: `overzicht-${uniqueToken()}.png`,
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

    const makeProgram = async ({
        title,
        startDate,
        endDate,
        finalEvent,
    }: {
        title: string;
        startDate: Date;
        endDate: Date;
        finalEvent?: number;
    }): Promise<number> => {
        const mediaId = await uploadMedia(`Banner ${title}`);
        const data: Record<string, unknown> = {
            title,
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            bannerImage: mediaId,
            description: lexicalDescription,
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

    const enrollmentFor = async (
        lessonId: number,
        userId: number,
    ): Promise<EnrollmentDoc | undefined> => {
        const res = await coach.get(
            `/api/lesson-enrollments?where[lesson][equals]=${lessonId}&limit=100&depth=0`,
        );

        expect(res.ok(), `GET enrollments of lesson ${lessonId}`).toBeTruthy();
        const { docs } = (await res.json()) as ListBody<EnrollmentDoc>;

        return docs.find((doc) => doc.user === userId);
    };

    const enrollmentStatusFor = async (lessonId: number, userId: number) =>
        (await enrollmentFor(lessonId, userId))?.status;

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

    test("a new member sees the welcome version and turns into the normal version after booking without a reload", async ({
        page,
    }) => {
        const token = uniqueToken();
        const firstName = `Lid${token}`;
        const member = await createFreshUser(firstName);
        const other = await createFreshUser(`Ander${token}`);
        const lessonTitle = `E2E eerste les ${token}`;
        const fullTitle = `E2E volle les ${token}`;
        const programTitle = `E2E startprogramma ${token}`;
        const lessonStart = amsterdamTime(1, 18, 30);
        const fullStart = amsterdamTime(2, 18, 0);
        const programStart = amsterdamTime(2, 0, 0);
        const programEnd = amsterdamTime(32, 0, 0);
        const lessonId = await makeLesson(lessonStart, lessonTitle, {
            type: "open_gym",
            spots: 4,
        });
        const fullLessonId = await makeLesson(fullStart, fullTitle, {
            spots: 1,
        });
        await makeEnrollment(other.id, fullLessonId, "assigned");
        await makeProgram({
            title: programTitle,
            startDate: programStart,
            endDate: programEnd,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");

        await expect(
            page.getByRole("heading", {
                level: 1,
                name: `Welkom bij Sportlab, ${firstName}.`,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page
                .locator("header")
                .getByRole("link", { name: "Les boeken", exact: true }),
        ).toBeVisible();
        await expect(page.getByText(/^Volgende les/)).toHaveCount(0);
        await expect(
            page.getByRole("heading", {
                name: "Plan je eerste les.",
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByRole("link", {
                name: "Plan je eerste les",
                exact: true,
            }),
        ).toHaveAttribute("href", "/dashboard/lessen#rooster");
        await expect(
            page.getByRole("heading", {
                name: "In drie stappen op weg.",
                exact: true,
            }),
        ).toBeVisible();
        const steps = page.locator("ol");

        await expect(steps).toHaveCount(1);
        await expect(steps.getByRole("listitem")).toHaveCount(3);

        const weekWithRoom = region(page, "Lessen met plek deze week");

        await expect(weekWithRoom).toBeVisible();
        await expect(
            weekWithRoom.getByRole("link", {
                name: lessonTitle,
                exact: true,
            }),
        ).toBeVisible();
        await expect(weekWithRoom.getByText(fullTitle)).toHaveCount(0);

        const bookButton = weekWithRoom.getByRole("button", {
            name: `Inschrijven: ${lessonTitle}, ${formatTime(lessonStart)}`,
            exact: true,
        });

        await expect(bookButton).toBeVisible();

        const programSection = region(page, programTitle);

        await expect(programSection).toBeVisible();
        await expect(
            programSection.getByRole("heading", { name: programTitle }),
        ).toBeVisible();
        await expect(
            programSection.getByText(`Start ${formatDayMonth(programStart)}`),
        ).toBeVisible();
        await expect(
            programSection.getByRole("link", { name: /^Bekijk programma/ }),
        ).toBeVisible();

        const progress = region(page, "Voortgang");

        await expect(progress).toBeVisible();
        await expect(
            progress.getByText("Nog leeg, en dat is prima.", { exact: true }),
        ).toBeVisible();

        await page.evaluate(() => {
            (window as MarkerWindow).overviewPageMarker = 1;
        });
        await bookButton.click();

        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            greeting(firstName),
        );
        expect(
            await page.evaluate(
                () => (window as MarkerWindow).overviewPageMarker,
            ),
        ).toBe(1);
        await expect(
            page.getByRole("heading", {
                name: "Plan je eerste les.",
                exact: true,
            }),
        ).toHaveCount(0);
        await expect(region(page, lessonTitle)).toBeVisible();
        await expect(region(page, "Lessen met plek deze week")).toHaveCount(0);

        const week = region(page, "Lessen deze week");

        await expect(week).toBeVisible();
        const row = week.getByRole("listitem").filter({ hasText: lessonTitle });

        await expect(
            row.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect
            .poll(() => enrollmentStatusFor(lessonId, member.id))
            .toBe("assigned");
    });

    test("the next-lesson panel shows the soonest booked lesson and cancels it only after Meld me af", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const soonerTitle = `E2E volgende les ${token}`;
        const laterTitle = `E2E latere les ${token}`;
        const soonerStart = amsterdamTime(1, 18, 30);
        const laterStart = amsterdamTime(3, 19, 0);
        const soonerId = await makeLesson(soonerStart, soonerTitle, {
            spots: 6,
            workoutBlocks: [
                {
                    name: "Warming-up",
                    duration: 10,
                    exercises: [
                        { name: "Roeien", description: "5 minuten rustig" },
                    ],
                },
            ],
        });
        const laterId = await makeLesson(laterStart, laterTitle, {
            spots: 6,
        });
        const soonerEnrollmentId = await makeEnrollment(
            member.id,
            soonerId,
            "assigned",
        );

        await makeEnrollment(member.id, laterId, "assigned");
        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");

        const panel = region(page, soonerTitle);

        await expect(panel).toBeVisible();
        await expect(
            panel.getByText("Volgende les · morgen", { exact: true }),
        ).toBeVisible();
        await expect(panel).toContainText(formatTime(soonerStart));
        await expect(panel).not.toContainText(laterTitle);
        await expect(
            panel.getByRole("link", {
                name: "Bekijk workout",
                exact: true,
            }),
        ).toHaveAttribute("href", `/dashboard/lessen/${soonerId}#workout`);

        const cancelButton = panel.getByRole("button", {
            name: "Afmelden",
            exact: true,
        });

        await expect(cancelButton).toBeVisible();
        await cancelButton.click();

        const dialog = page.getByRole("dialog");

        await expect(dialog).toBeVisible();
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
        await expect(panel).toBeVisible();
        expect(await enrollmentStatus(coach, soonerEnrollmentId)).toBe(
            "assigned",
        );

        await cancelButton.click();
        await expect(dialog).toBeVisible();
        await dialog
            .getByRole("button", { name: "Meld me af", exact: true })
            .click();
        await expect(dialog).toBeHidden();
        await expect(region(page, soonerTitle)).toHaveCount(0);
        expect(await enrollmentStatus(coach, soonerEnrollmentId)).toBe(
            "cancelled",
        );

        const laterPanel = region(page, laterTitle);

        await expect(laterPanel).toBeVisible();
        const viewLesson = laterPanel.getByRole("link", {
            name: "Bekijk les",
            exact: true,
        });

        await expect(viewLesson).toBeVisible();
        await expect(viewLesson).toHaveAttribute(
            "href",
            new RegExp(`/dashboard/lessen/${laterId}(#workout)?$`),
        );
    });

    test("booking an open gym lesson from the week list turns it into Ingeschreven", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const title = `E2E open gym ${token}`;
        const start = amsterdamTime(2, 18, 0);
        const lessonId = await makeLesson(start, title, {
            type: "open_gym",
            spots: 5,
        });
        // A booking outside the 7-day window makes this a normal member page without
        // showing another lesson in the week list.
        const outsideId = await makeLesson(
            amsterdamTime(20, 18, 0),
            `E2E buiten de week ${token}`,
            { type: "open_gym", spots: 5 },
        );

        await makeEnrollment(member.id, outsideId, "assigned");
        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");

        const week = region(page, "Lessen deze week");

        await expect(week).toBeVisible();
        const row = week.getByRole("listitem").filter({ hasText: title });

        await expect(row).toBeVisible();
        await expect(
            row.getByRole("link", { name: title, exact: true }),
        ).toBeVisible();

        const bookButton = row.getByRole("button", {
            name: `Inschrijven: ${title}, ${formatTime(start)}`,
            exact: true,
        });

        await expect(bookButton).toBeVisible();
        await bookButton.click();
        await expect(
            row.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect(
            row.getByRole("button", { name: /^Inschrijven:/ }),
        ).toHaveCount(0);
        await expect
            .poll(() => enrollmentStatusFor(lessonId, member.id))
            .toBe("assigned");
    });

    test("a lesson waitlist offer is confirmed from the notice and assigns the spot", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const other = await createFreshUser(`Ander${token}`);
        const title = `E2E wachtlijst les ${token}`;
        const start = amsterdamTime(2, 18, 0);
        const lessonId = await makeLesson(start, title, {
            type: "open_gym",
            spots: 1,
        });
        const otherEnrollmentId = await makeEnrollment(
            other.id,
            lessonId,
            "assigned",
        );

        await makeEnrollment(member.id, lessonId, "waitlisted");

        const cancelOther = await coach.patch(
            `/api/lesson-enrollments/${otherEnrollmentId}`,
            { data: { status: "cancelled" } },
        );

        expect(cancelOther.ok(), "PATCH other enrollment").toBeTruthy();
        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");

        const notice = waitlistNotice(page, title);

        await expect(notice).toBeVisible();
        await expect(
            notice.getByRole("heading", {
                name: `Er is een plek vrij bij ${title}.`,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            notice.getByRole("button", { name: /^Bevestig plek/ }),
        ).toBeVisible();
        await expect(
            notice.getByRole("button", { name: /^Laat plek gaan/ }),
        ).toBeVisible();

        await notice.getByRole("button", { name: /^Bevestig plek/ }).click();
        await expect(
            page.getByRole("heading", {
                name: `Er is een plek vrij bij ${title}.`,
                exact: true,
            }),
        ).toHaveCount(0);
        await expect
            .poll(() => enrollmentStatusFor(lessonId, member.id))
            .toBe("assigned");
    });

    test("the soonest offered spot is in the notice and leaving an event spot cancels the registration", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const other = await createFreshUser(`Ander${token}`);
        const lessonTitle = `E2E wachtlijst les ${token}`;
        const eventTitle = `E2E wachtlijst event ${token}`;
        const lessonStart = amsterdamTime(4, 18, 0);
        const eventStart = amsterdamTime(2, 10, 0);
        const lessonId = await makeLesson(lessonStart, lessonTitle, {
            type: "open_gym",
            spots: 1,
        });
        const otherLessonEnrollmentId = await makeEnrollment(
            other.id,
            lessonId,
            "assigned",
        );

        await makeEnrollment(member.id, lessonId, "waitlisted");

        const eventId = await makeEvent({
            title: eventTitle,
            startsAt: eventStart,
            capacity: 1,
        });
        const otherRegistrationId = await makeRegistration(
            eventId,
            other.id,
            "registered",
        );

        await makeRegistration(eventId, member.id, "waitlist");

        const cancelLesson = await coach.patch(
            `/api/lesson-enrollments/${otherLessonEnrollmentId}`,
            { data: { status: "cancelled" } },
        );

        expect(cancelLesson.ok(), "PATCH other enrollment").toBeTruthy();
        const cancelEvent = await coach.patch(
            `/api/event-registrations/${otherRegistrationId}`,
            { data: { status: "cancelled" } },
        );

        expect(cancelEvent.ok(), "PATCH other registration").toBeTruthy();
        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");

        const notice = waitlistNotice(page, eventTitle);

        await expect(notice).toBeVisible();
        await expect(
            page.getByRole("heading", {
                name: `Er is een plek vrij bij ${eventTitle}.`,
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByRole("heading", {
                name: `Er is een plek vrij bij ${lessonTitle}.`,
                exact: true,
            }),
        ).toHaveCount(0);
        await notice.getByRole("button", { name: /^Laat plek gaan/ }).click();
        await expect(
            page.getByRole("heading", {
                name: `Er is een plek vrij bij ${eventTitle}.`,
                exact: true,
            }),
        ).toHaveCount(0);
        await expect
            .poll(
                async () => (await registrationFor(eventId, member.id))?.status,
            )
            .toBe("cancelled");
        await expect(
            page.getByRole("heading", {
                name: `Er is een plek vrij bij ${lessonTitle}.`,
                exact: true,
            }),
        ).toBeVisible();
    });

    test("registering from an event card works and a program's final event stays in the program card", async ({
        page,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const programTitle = `E2E programma ${token}`;
        const openEventTitle = `E2E open event ${token}`;
        const finalEventTitle = `E2E eindevent ${token}`;
        const programStart = amsterdamTime(-8, 0, 0);
        const programEnd = amsterdamTime(33, 0, 0);
        const openEventStart = amsterdamTime(3, 19, 0);
        const finalEventStart = amsterdamTime(5, 19, 0);
        const finalEventId = await makeEvent({
            title: finalEventTitle,
            startsAt: finalEventStart,
            capacity: 10,
        });
        const programId = await makeProgram({
            title: programTitle,
            startDate: programStart,
            endDate: programEnd,
            finalEvent: finalEventId,
        });

        // A past lesson of the program gives the "Lessen gevolgd" fact its value.
        await makeLesson(
            amsterdamTime(-2, 18, 0),
            `E2E les in programma ${token}`,
            {
                program: programId,
            },
        );
        await enrollInProgram(member.id, programId);
        const openEventId = await makeEvent({
            title: openEventTitle,
            startsAt: openEventStart,
            capacity: 5,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");

        const program = region(page, programTitle);

        await expect(program).toBeVisible();
        await expect(program.getByText("Jouw programma")).toBeVisible();
        await expect(program.getByText(/van \d+ weken/)).toBeVisible();
        await expect(
            program.getByRole("img", { name: /^Week \d+ van \d+$/ }),
        ).toBeVisible();
        await expect(program.getByText("Lessen gevolgd")).toBeVisible();
        await expect(
            program.getByText("Eindevent", { exact: true }),
        ).toBeVisible();
        await expect(program.getByText(finalEventTitle)).toBeVisible();

        const events = region(page, "Events");

        await expect(events).toBeVisible();
        await expect(
            events.getByRole("heading", {
                name: finalEventTitle,
                level: 3,
            }),
        ).toHaveCount(0);
        const eventItem = events
            .getByRole("listitem")
            .filter({ hasText: openEventTitle });

        await expect(
            eventItem.getByRole("heading", {
                name: openEventTitle,
                level: 3,
            }),
        ).toBeVisible();
        await eventItem
            .getByRole("button", {
                name: `Inschrijven: ${openEventTitle}`,
                exact: true,
            })
            .click();
        await expect(
            eventItem.getByText("Ingeschreven", { exact: true }),
        ).toBeVisible();
        await expect(
            eventItem.getByRole("button", {
                name: `Inschrijven: ${openEventTitle}`,
            }),
        ).toHaveCount(0);
        await expect
            .poll(
                async () =>
                    (await registrationFor(openEventId, member.id))?.status,
            )
            .toBe("registered");
    });

    test("progress shows Dutch values, changes and the trend without another member's measurements", async ({
        page,
        playwright,
        baseURL,
    }) => {
        const token = uniqueToken();
        const member = await createFreshUser(`Lid${token}`);
        const other = await createFreshUser(`Ander${token}`);
        const oldDate = amsterdamTime(-20, 10, 0);
        const previousDate = amsterdamTime(-5, 10, 0);
        const latestDate = amsterdamTime(-1, 10, 0);
        const memberApi = await openContext(playwright, baseURL);

        extraContexts.push(memberApi);
        await loginViaApi(memberApi, member.email);
        for (const [measuredAt, values] of [
            [
                oldDate,
                {
                    weight: 75.2,
                    bodyFatPercentage: 20.4,
                    muscleMass: 55.2,
                },
            ],
            [
                previousDate,
                {
                    weight: 73.6,
                    bodyFatPercentage: 19.0,
                    muscleMass: 54.0,
                },
            ],
            [
                latestDate,
                {
                    weight: 72.4,
                    bodyFatPercentage: 18.5,
                    muscleMass: 53.4,
                },
            ],
        ] as const) {
            await postId(memberApi, "/api/health-measurements", {
                measuredAt: measuredAt.toISOString(),
                ...values,
            });
        }

        const otherApi = await openContext(playwright, baseURL);

        extraContexts.push(otherApi);
        await loginViaApi(otherApi, other.email);
        await postId(otherApi, "/api/health-measurements", {
            measuredAt: amsterdamTime(-10, 10, 0).toISOString(),
            weight: 199.9,
            bodyFatPercentage: 47.7,
            muscleMass: 77.7,
        });

        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");

        const progress = region(page, "Voortgang");

        await expect(progress).toBeVisible();
        await expect(progress.getByText(/Laatste meting op/)).toBeVisible();
        await expect(progress.getByText("72,4")).toBeVisible();
        await expect(progress.getByText("18,5")).toBeVisible();
        await expect(progress.getByText("53,4")).toBeVisible();

        const since = formatShortDate(previousDate);

        await expect(
            progress.getByText(`\u22121,2 kg sinds ${since}`, { exact: true }),
        ).toBeVisible();
        await expect(
            progress.getByText(
                new RegExp(`\u22120,5\\s*%\\s*sinds ${escapeRegExp(since)}`),
            ),
        ).toBeVisible();
        await expect(
            progress.getByText(
                new RegExp(`\u22120,6\\s*kg\\s*sinds ${escapeRegExp(since)}`),
            ),
        ).toBeVisible();
        await expect(
            progress.getByRole("img", {
                name: /^Gewicht daalt van 75,2 kg op .+ naar 72,4 kg op .+$/,
            }),
        ).toBeVisible();
        await expect(progress).not.toContainText("199,9");
        await expect(progress).not.toContainText("47,7");
        await expect(progress).not.toContainText("77,7");
        await expect(
            progress.getByText("Nog leeg, en dat is prima.", { exact: true }),
        ).toHaveCount(0);
    });

    test("a coach gets the normal version and never the welcome version", async ({
        page,
    }) => {
        const token = uniqueToken();
        const coachUser = await createFreshUser(`Coach${token}`, ["coach"]);

        await loginViaApi(page.request, coachUser.email);
        await page.goto("/dashboard");

        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            greeting(coachUser.firstName),
        );
        await expect(page.getByText(/^Welkom bij Sportlab/)).toHaveCount(0);
        await expect(
            page.getByRole("heading", {
                name: "Plan je eerste les.",
                exact: true,
            }),
        ).toHaveCount(0);
        await expect(
            page.getByRole("heading", {
                name: "Nog geen les gepland.",
                exact: true,
            }),
        ).toBeVisible();
        await expect(
            page.getByRole("link", { name: "Bekijk lessen", exact: true }),
        ).toBeVisible();
    });

    test("both versions have no horizontal overflow at 360px and the mobile Les boeken link is visible", async ({
        page,
    }) => {
        const token = uniqueToken();
        const firstName = `Lid${token}`;
        const member = await createFreshUser(firstName);
        const title = `E2E overzicht telefoonles met een lange titel ${token}`;
        const start = amsterdamTime(1, 18, 30);
        const lessonId = await makeLesson(start, title, {
            type: "open_gym",
            spots: 5,
        });

        await page.setViewportSize({ width: 360, height: 780 });
        await loginViaApi(page.request, member.email);
        await page.goto("/dashboard");
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: `Welkom bij Sportlab, ${firstName}.`,
                exact: true,
            }),
        ).toBeVisible();
        await expectNoHorizontalOverflow(page);

        await makeEnrollment(member.id, lessonId, "assigned");
        await page.reload();
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            greeting(firstName),
        );
        const week = region(page, "Lessen deze week");

        await expect(week).toBeVisible();
        await expect(
            week.getByRole("listitem").filter({ hasText: title }),
        ).toBeVisible();
        await expectNoHorizontalOverflow(page);
        await expect(
            page
                .locator("main")
                .getByRole("link", { name: "Les boeken", exact: true }),
        ).toBeVisible();
    });
});

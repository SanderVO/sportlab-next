import {
    expect,
    test,
    type APIRequestContext,
    type PlaywrightWorkerArgs,
} from "@playwright/test";

import { DAY, HOUR, USERS, loginViaApi } from "./fixtures";
import { linkIn, requireMailpit, waitForEmail } from "./mailpit";

/** Payload only reads the auth cookie when the request carries an allowed Origin (csrf). */
const openContext = async (
    playwright: PlaywrightWorkerArgs["playwright"],
    baseURL: string | undefined,
    email: string,
) => {
    const context = await playwright.request.newContext({
        baseURL,
        extraHTTPHeaders: { origin: baseURL ?? "" },
    });
    await loginViaApi(context, email);

    return context;
};

const create = async (
    context: APIRequestContext,
    collection: string,
    data: object,
    headers?: Record<string, string>,
) => {
    const res = await context.post(`/api/${collection}`, { data, headers });
    expect(res.status(), `POST ${collection}`).toBe(201);

    return ((await res.json()) as { doc: { id: number } }).doc.id;
};

const userId = async (context: APIRequestContext) => {
    const res = await context.get("/api/users/me");

    return ((await res.json()) as { user: { id: number } }).user.id;
};

const textNode = (text: string, format = 0) => ({
    type: "text",
    version: 1,
    text,
    format,
    detail: 0,
    mode: "normal",
    style: "",
});

const paragraphNode = (children: object[]) => ({
    type: "paragraph",
    version: 1,
    direction: "ltr",
    format: "",
    indent: 0,
    textFormat: 0,
    children,
});

test.describe("Emails", () => {
    test.beforeEach(requireMailpit);

    test("tells the next member on the waitlist about a free spot", async ({
        playwright,
        baseURL,
    }) => {
        const coach = await openContext(playwright, baseURL, USERS.coach.email);
        const member = await openContext(
            playwright,
            baseURL,
            USERS.member.email,
        );
        const enrollmentIds: number[] = [];
        let lessonId: number | undefined;

        try {
            const start = Date.now() + 5 * DAY * 1000;
            lessonId = await create(coach, "lessons", {
                title: "E2E wachtlijst & mail",
                // Open gym costs no credit.
                type: "open_gym",
                // Spots are only offered for lessons members can book.
                status: "open",
                spots: 1,
                startDate: new Date(start).toISOString(),
                endDate: new Date(start + HOUR * 1000).toISOString(),
            });
            const taken = await create(coach, "lesson-enrollments", {
                user: await userId(coach),
                lesson: lessonId,
                status: "assigned",
            });
            enrollmentIds.push(taken);
            enrollmentIds.push(
                await create(coach, "lesson-enrollments", {
                    user: await userId(member),
                    lesson: lessonId,
                    status: "waitlisted",
                }),
            );

            const since = new Date();
            const res = await coach.patch(`/api/lesson-enrollments/${taken}`, {
                data: { status: "cancelled" },
            });
            expect(res.ok(), "PATCH enrollment").toBeTruthy();

            const email = await waitForEmail(USERS.member.email, { since });
            expect(email.Subject).toBe("Er is een plek vrijgekomen");
            expect(email.Text).toContain(
                `Hoi ${USERS.member.firstName}, er is een plek vrijgekomen voor E2E wachtlijst & mail.`,
            );
            expect(email.Text).toMatch(
                /Datum: [A-Z].* \d{4}\s+Tijd: \d\d:\d\d/,
            );
            expect(linkIn(email, "/dashboard")).toBeTruthy();
        } finally {
            for (const id of enrollmentIds) {
                await coach.delete(`/api/lesson-enrollments/${id}`);
            }

            if (lessonId !== undefined) {
                await coach.delete(
                    `/api/lesson-exercise-tracking?where[lesson][equals]=${lessonId}`,
                );
                await coach.delete(`/api/lessons/${lessonId}`);
            }

            await coach.dispose();
            await member.dispose();
        }
    });

    test("sends the message of a website form in our look", async ({
        playwright,
        baseURL,
    }) => {
        const admin = await openContext(playwright, baseURL, USERS.admin.email);
        const to = `formulier-${Date.now()}@example.test`;
        const since = new Date();
        let formId: number | undefined;

        try {
            formId = await create(admin, "forms", {
                title: "E2E formulier",
                submitButtonLabel: "Verstuur",
                fields: [{ blockType: "text", name: "naam", label: "Naam" }],
                confirmationType: "message",
                confirmationMessage: {
                    root: {
                        ...paragraphNode([paragraphNode([textNode("Dank!")])]),
                        type: "root",
                    },
                },
                emails: [
                    {
                        emailTo: to,
                        emailFrom: "Sportlab <noreply@sportlab.test>",
                        subject: "Nieuw bericht",
                        message: {
                            root: {
                                ...paragraphNode([
                                    paragraphNode([
                                        textNode("Bericht van "),
                                        textNode("{{naam}}", 1),
                                    ]),
                                ]),
                                type: "root",
                            },
                        },
                    },
                ],
            });
            await create(
                admin,
                "form-submissions",
                {
                    form: formId,
                    submissionData: [
                        { field: "naam", value: "<b>Lisa</b> & Co" },
                    ],
                },
                { "x-turnstile-token": "e2e" },
            );

            const email = await waitForEmail(to, { since });
            // What a visitor types stays text.
            expect(email.HTML).not.toContain("<b>Lisa</b>");
            expect(email.Text).toContain("Bericht van <b>Lisa</b> & Co");
            expect(email.Text).toContain("omdat er een formulier is ingevuld");
        } finally {
            if (formId !== undefined) {
                await admin.delete(
                    `/api/form-submissions?where[form][equals]=${formId}`,
                );
                await admin.delete(`/api/forms/${formId}`);
            }

            await admin.dispose();
        }
    });
});

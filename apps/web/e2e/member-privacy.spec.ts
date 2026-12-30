import { expect, test, type APIRequestContext } from "@playwright/test";

import { E2E_PASSWORD, USERS, loginViaApi } from "./fixtures";
import {
    createEnrollment,
    createLesson,
    memberId,
    openContext,
} from "./lessonHelpers";

type JsonDoc = Record<string, unknown> & { id: number };
type ListResponse = { docs: JsonDoc[]; totalDocs: number };
type GraphQlResult = {
    data?: Record<string, unknown> | null;
    errors?: Array<{ message: string }>;
};

const ONE_PIXEL_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
);

const refused = (status: number) => status === 403 || status === 404;

const relationId = (value: unknown): number | undefined => {
    if (typeof value === "number") return value;
    if (typeof value === "object" && value !== null && "id" in value) {
        const id = (value as { id?: unknown }).id;

        return typeof id === "number" ? id : undefined;
    }

    return undefined;
};

const jsonDoc = async (res: { json: () => Promise<unknown> }) =>
    (await res.json()) as JsonDoc & {
        user?: unknown;
        status?: string;
        workoutBlocks?: unknown;
        registrations?: unknown;
    };

/** POST responses wrap the new document in `doc`; GET responses return it directly. */
const createdDocId = async (res: { json: () => Promise<unknown> }) => {
    const body = (await res.json()) as { doc?: { id?: number } };
    const id = body.doc?.id;

    expect(id, "created document id").toBeDefined();

    return id ?? 0;
};

const listJson = async (
    context: APIRequestContext,
    path: string,
): Promise<ListResponse> => {
    const res = await context.get(path);

    expect(res.ok(), `GET ${path} -> ${res.status()}`).toBeTruthy();

    return (await res.json()) as ListResponse;
};

const createRegistration = async (
    coach: APIRequestContext,
    data: Record<string, unknown>,
) => {
    const res = await coach.post("/api/event-registrations", { data });

    expect(res.status(), "POST /api/event-registrations").toBe(201);

    return ((await res.json()) as { doc: { id: number } }).doc.id;
};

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
                        text: "Een beschrijving voor de privacytest.",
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

test("a member cannot see or change another participant's records", async ({
    playwright,
    baseURL,
}) => {
    const coach = await openContext(playwright, baseURL);
    const member = await openContext(playwright, baseURL);
    const admin = await openContext(playwright, baseURL);

    const token = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const otherFirstName = `Zuster${token}`;
    const otherLastName = `Verborgen${token}`;
    const otherEmail = `privacy-${token}@example.test`;
    const guestFirstName = `Gast${token}`;
    const guestLastName = `Geheim${token}`;
    const guestEmail = `guest-${token}@example.test`;
    const secrets = [
        otherFirstName,
        otherLastName,
        otherEmail,
        guestFirstName,
        guestLastName,
        guestEmail,
    ];

    const created: {
        lessonIds: number[];
        enrollmentIds: number[];
        registrationIds: number[];
        programEnrollmentIds: number[];
        eventId?: number;
        programId?: number;
        mediaId?: number;
        otherUserId?: number;
    } = {
        lessonIds: [],
        enrollmentIds: [],
        registrationIds: [],
        programEnrollmentIds: [],
    };

    const remove = async (context: APIRequestContext, path: string) => {
        const res = await context.delete(path);

        if (res.status() === 404) return;
        expect(res.ok(), `DELETE ${path} -> ${res.status()}`).toBeTruthy();
    };

    const cleanup = async () => {
        for (const id of created.lessonIds) {
            // Enrolling creates an exercise log, which keeps the lesson from being deleted.
            await remove(
                coach,
                `/api/lesson-exercise-tracking?where[lesson][equals]=${id}`,
            );
        }
        for (const id of created.registrationIds) {
            await remove(coach, `/api/event-registrations/${id}`);
        }
        if (created.eventId !== undefined) {
            const registrations = await listJson(
                coach,
                `/api/event-registrations?where[event][equals]=${created.eventId}&limit=200&depth=0`,
            );

            for (const doc of registrations.docs) {
                await remove(coach, `/api/event-registrations/${doc.id}`);
            }
            await remove(coach, `/api/events/${created.eventId}`);
        }
        for (const id of created.programEnrollmentIds) {
            await remove(coach, `/api/program-enrollments/${id}`);
        }
        if (created.programId !== undefined) {
            const enrollments = await listJson(
                coach,
                `/api/program-enrollments?where[program][equals]=${created.programId}&limit=200&depth=0`,
            );

            for (const doc of enrollments.docs) {
                await remove(coach, `/api/program-enrollments/${doc.id}`);
            }
            await remove(coach, `/api/programs/${created.programId}`);
        }
        if (created.mediaId !== undefined) {
            await remove(admin, `/api/media/${created.mediaId}`);
        }
        for (const id of created.enrollmentIds) {
            await remove(coach, `/api/lesson-enrollments/${id}`);
        }
        for (const id of created.lessonIds) {
            const enrollments = await listJson(
                coach,
                `/api/lesson-enrollments?where[lesson][equals]=${id}&limit=200&depth=0`,
            );

            for (const doc of enrollments.docs) {
                await remove(coach, `/api/lesson-enrollments/${doc.id}`);
            }
            await remove(coach, `/api/lessons/${id}`);
        }
        if (created.otherUserId !== undefined) {
            await remove(admin, `/api/users/${created.otherUserId}`);
        }
    };

    try {
        await loginViaApi(coach, USERS.coach.email);
        await loginViaApi(member, USERS.member.email);
        await loginViaApi(admin, USERS.admin.email);
        const memberUserId = await memberId(member);

        // Someone else, with a name and email that never appear anywhere near this member.
        const userRes = await admin.post("/api/users", {
            data: {
                email: otherEmail,
                password: E2E_PASSWORD,
                firstName: otherFirstName,
                lastName: otherLastName,
                roles: ["user"],
                status: "active",
            },
        });
        expect(userRes.status(), "POST /api/users").toBe(201);
        const otherUser = await createdDocId(userRes);
        created.otherUserId = otherUser;

        const day = 24 * 60 * 60 * 1000;
        const later = (days: number) => new Date(Date.now() + days * day);

        // Two lessons: one where the other person has a spot and one where they wait.
        const lessonA = await createLesson(coach, later(2), {
            title: `Privacyles A ${token}`,
            spots: 10,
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
        created.lessonIds.push(lessonA);
        const lessonB = await createLesson(coach, later(3), {
            title: `Privacyles B ${token}`,
            spots: 1,
        });
        created.lessonIds.push(lessonB);

        const ownEnrollmentA = await createEnrollment(
            coach,
            memberUserId,
            lessonA,
            "assigned",
        );
        const otherEnrollmentA = await createEnrollment(
            coach,
            otherUser,
            lessonA,
            "assigned",
        );
        const ownEnrollmentB = await createEnrollment(
            coach,
            memberUserId,
            lessonB,
            "assigned",
        );
        const otherWaitlistB = await createEnrollment(
            coach,
            otherUser,
            lessonB,
            "waitlisted",
        );
        created.enrollmentIds.push(
            ownEnrollmentA,
            otherEnrollmentA,
            ownEnrollmentB,
            otherWaitlistB,
        );

        const trackingOf = async (lessonId: number) => {
            const { docs } = await listJson(
                coach,
                `/api/lesson-exercise-tracking?where[lesson][equals]=${lessonId}&limit=100&depth=0`,
            );

            return docs;
        };
        const lessonATracking = await trackingOf(lessonA);
        const otherTracking = lessonATracking.find(
            (doc) => relationId(doc.user) === otherUser,
        );
        const ownTracking = lessonATracking.find(
            (doc) => relationId(doc.user) === memberUserId,
        );
        expect(otherTracking, "exercise log of the other person").toBeTruthy();
        expect(ownTracking, "own exercise log").toBeTruthy();
        if (!otherTracking || !ownTracking) return;
        const otherTrackingId = otherTracking.id;
        const ownTrackingId = ownTracking.id;

        // An event with a member's registration (the other person), a guest's, and our own.
        const eventRes = await coach.post("/api/events", {
            data: {
                title: `Privacy event ${token}`,
                eventType: "special",
                startsAt: later(7).toISOString(),
                location: "Testlocatie",
                signupEnabled: true,
                _status: "published",
            },
        });
        expect(eventRes.status(), "POST /api/events").toBe(201);
        const eventId = await createdDocId(eventRes);
        created.eventId = eventId;

        const otherRegistration = await createRegistration(coach, {
            user: otherUser,
            event: eventId,
            status: "registered",
        });
        const guestRegistration = await createRegistration(coach, {
            event: eventId,
            guestFirstName,
            guestLastName,
            guestEmail,
            status: "registered",
        });
        const ownRegistration = await createRegistration(coach, {
            user: memberUserId,
            event: eventId,
            status: "registered",
        });
        created.registrationIds.push(
            otherRegistration,
            guestRegistration,
            ownRegistration,
        );

        // A program: the banner upload needs an admin, the program and enrollments the coach.
        const mediaRes = await admin.post("/api/media", {
            multipart: {
                _payload: JSON.stringify({ alt: "Privacy test banner" }),
                file: {
                    name: "privacy-banner.png",
                    mimeType: "image/png",
                    buffer: ONE_PIXEL_PNG,
                },
            },
        });
        expect(mediaRes.status(), "POST /api/media").toBe(201);
        const mediaId = await createdDocId(mediaRes);
        created.mediaId = mediaId;

        const programRes = await coach.post("/api/programs", {
            data: {
                title: `Privacytraject ${token}`,
                startDate: new Date().toISOString(),
                endDate: later(30).toISOString(),
                bannerImage: mediaId,
                description: lexicalDescription,
            },
        });
        expect(programRes.status(), "POST /api/programs").toBe(201);
        const programId = await createdDocId(programRes);
        created.programId = programId;

        const createProgramEnrollment = async (userId: number) => {
            const res = await coach.post("/api/program-enrollments", {
                data: { user: userId, program: programId, status: "enrolled" },
            });

            expect(res.status(), "POST /api/program-enrollments").toBe(201);

            return ((await res.json()) as { doc: { id: number } }).doc.id;
        };
        const ownProgramEnrollment =
            await createProgramEnrollment(memberUserId);
        const otherProgramEnrollment = await createProgramEnrollment(otherUser);
        created.programEnrollmentIds.push(
            ownProgramEnrollment,
            otherProgramEnrollment,
        );

        // --- Lists and filters only show the member's own records. ---
        const enrollmentList = await listJson(
            member,
            "/api/lesson-enrollments?limit=200&depth=0",
        );
        const enrollmentIds = enrollmentList.docs.map((doc) => doc.id);
        expect(enrollmentIds).toContain(ownEnrollmentA);
        expect(enrollmentIds).toContain(ownEnrollmentB);
        expect(enrollmentIds).not.toContain(otherEnrollmentA);
        expect(enrollmentIds).not.toContain(otherWaitlistB);

        for (const [path, expectedOwn] of [
            [
                `/api/lesson-enrollments?where[lesson][equals]=${lessonA}&limit=100&depth=0`,
                ownEnrollmentA,
            ],
            [
                `/api/lesson-enrollments?where[lesson][equals]=${lessonB}&limit=100&depth=0`,
                ownEnrollmentB,
            ],
        ] as const) {
            const list = await listJson(member, path);
            const ids = list.docs.map((doc) => doc.id);
            expect(ids).toContain(expectedOwn);
            expect(ids).not.toContain(otherEnrollmentA);
            expect(ids).not.toContain(otherWaitlistB);
        }
        expect(
            (
                await listJson(
                    member,
                    `/api/lesson-enrollments?where[user][equals]=${otherUser}&limit=100&depth=0`,
                )
            ).totalDocs,
        ).toBe(0);

        const trackingList = await listJson(
            member,
            "/api/lesson-exercise-tracking?limit=200&depth=0",
        );
        const trackingIds = trackingList.docs.map((doc) => doc.id);
        expect(trackingIds).toContain(ownTrackingId);
        expect(trackingIds).not.toContain(otherTrackingId);

        const trackingByLesson = await listJson(
            member,
            `/api/lesson-exercise-tracking?where[lesson][equals]=${lessonA}&limit=100&depth=0`,
        );
        expect(trackingByLesson.docs.map((doc) => doc.id)).toContain(
            ownTrackingId,
        );
        expect(trackingByLesson.docs.map((doc) => doc.id)).not.toContain(
            otherTrackingId,
        );
        expect(
            (
                await listJson(
                    member,
                    `/api/lesson-exercise-tracking?where[user][equals]=${otherUser}&limit=100&depth=0`,
                )
            ).totalDocs,
        ).toBe(0);

        const registrationList = await listJson(
            member,
            "/api/event-registrations?limit=200&depth=0",
        );
        const registrationIds = registrationList.docs.map((doc) => doc.id);
        expect(registrationIds).toContain(ownRegistration);
        expect(registrationIds).not.toContain(otherRegistration);
        expect(registrationIds).not.toContain(guestRegistration);

        const registrationsByEvent = await listJson(
            member,
            `/api/event-registrations?where[event][equals]=${eventId}&limit=100&depth=0`,
        );
        expect(registrationsByEvent.docs.map((doc) => doc.id)).toEqual([
            ownRegistration,
        ]);
        expect(
            (
                await listJson(
                    member,
                    `/api/event-registrations?where[user][equals]=${otherUser}&limit=100&depth=0`,
                )
            ).totalDocs,
        ).toBe(0);
        expect(
            (
                await listJson(
                    member,
                    `/api/event-registrations?where[guestEmail][equals]=${guestEmail}&limit=100&depth=0`,
                )
            ).totalDocs,
        ).toBe(0);

        const programEnrollmentList = await listJson(
            member,
            "/api/program-enrollments?limit=200&depth=0",
        );
        const programEnrollmentIds = programEnrollmentList.docs.map(
            (doc) => doc.id,
        );
        expect(programEnrollmentIds).toContain(ownProgramEnrollment);
        expect(programEnrollmentIds).not.toContain(otherProgramEnrollment);

        const programEnrollmentsOfProgram = await listJson(
            member,
            `/api/program-enrollments?where[program][equals]=${programId}&limit=100&depth=0`,
        );
        expect(programEnrollmentsOfProgram.docs.map((doc) => doc.id)).toEqual([
            ownProgramEnrollment,
        ]);
        expect(
            (
                await listJson(
                    member,
                    `/api/program-enrollments?where[user][equals]=${otherUser}&limit=100&depth=0`,
                )
            ).totalDocs,
        ).toBe(0);

        // --- Fetching one record by id: own works, someone else's is refused. ---
        for (const [path, label] of [
            [`/api/lesson-enrollments/${ownEnrollmentA}`, "own enrollment"],
            [
                `/api/lesson-exercise-tracking/${ownTrackingId}`,
                "own exercise log",
            ],
            [`/api/event-registrations/${ownRegistration}`, "own registration"],
            [
                `/api/program-enrollments/${ownProgramEnrollment}`,
                "own program enrollment",
            ],
        ] as const) {
            const res = await member.get(path);
            expect(res.status(), `GET ${label}`).toBe(200);
        }

        for (const [path, label] of [
            [`/api/lesson-enrollments/${otherEnrollmentA}`, "other enrollment"],
            [
                `/api/lesson-enrollments/${otherWaitlistB}`,
                "other waitlist place",
            ],
            [
                `/api/lesson-exercise-tracking/${otherTrackingId}`,
                "other exercise log",
            ],
            [
                `/api/event-registrations/${otherRegistration}`,
                "other member registration",
            ],
            [
                `/api/event-registrations/${guestRegistration}`,
                "guest registration",
            ],
            [
                `/api/program-enrollments/${otherProgramEnrollment}`,
                "other program enrollment",
            ],
        ] as const) {
            const res = await member.get(path);
            expect(
                refused(res.status()),
                `GET ${label} -> ${res.status()}`,
            ).toBe(true);
        }

        // --- Depth 2 documents don't carry registrations or participant names. ---
        const eventView = await member.get(`/api/events/${eventId}?depth=2`);
        expect(eventView.ok(), "GET event as member").toBeTruthy();
        const eventDoc = (await jsonDoc(eventView)) as JsonDoc & {
            registrations?: unknown;
        };
        const eventText = JSON.stringify(eventDoc);
        for (const secret of secrets) {
            expect(
                eventText,
                `event document contains ${secret}`,
            ).not.toContain(secret);
        }
        expect(
            Array.isArray(eventDoc.registrations)
                ? eventDoc.registrations.length
                : 0,
            "event document carries registrations",
        ).toBe(0);

        for (const lessonId of [lessonA, lessonB]) {
            const res = await member.get(`/api/lessons/${lessonId}?depth=2`);
            expect(res.ok(), `GET lesson ${lessonId} as member`).toBeTruthy();
            const lessonText = JSON.stringify(await res.json());
            for (const secret of secrets) {
                expect(
                    lessonText,
                    `lesson document contains ${secret}`,
                ).not.toContain(secret);
            }
        }

        // --- /api/users only lists the member and coaches; another member is refused. ---
        const users = await listJson(member, "/api/users?limit=200&depth=0");
        expect(users.docs.some((doc) => doc.id === memberUserId)).toBe(true);
        expect(users.docs.some((doc) => doc.isCoach === true)).toBe(true);
        for (const doc of users.docs) {
            const roles = Array.isArray(doc.roles) ? doc.roles : [];
            expect(
                doc.id === memberUserId ||
                    doc.isCoach === true ||
                    roles.includes("coach"),
                `unexpected user ${doc.id} in the member's user list`,
            ).toBe(true);
        }
        expect(users.docs.map((doc) => doc.id)).not.toContain(otherUser);

        const otherUserRes = await member.get(`/api/users/${otherUser}`);
        expect(
            refused(otherUserRes.status()),
            `GET other member -> ${otherUserRes.status()}`,
        ).toBe(true);
        const ownUserRes = await member.get(`/api/users/${memberUserId}`);
        expect(ownUserRes.status()).toBe(200);

        // --- The member cannot change or delete the other person's records. ---
        const otherEnrollmentBefore = await jsonDoc(
            await coach.get(`/api/lesson-enrollments/${otherEnrollmentA}`),
        );
        expect(otherEnrollmentBefore.status).toBe("assigned");

        const changeOtherEnrollment = await member.patch(
            `/api/lesson-enrollments/${otherEnrollmentA}`,
            { data: { status: "cancelled" } },
        );
        expect(
            refused(changeOtherEnrollment.status()),
            `PATCH other enrollment -> ${changeOtherEnrollment.status()}`,
        ).toBe(true);
        const deleteOtherEnrollment = await member.delete(
            `/api/lesson-enrollments/${otherEnrollmentA}`,
        );
        expect(
            refused(deleteOtherEnrollment.status()),
            `DELETE other enrollment -> ${deleteOtherEnrollment.status()}`,
        ).toBe(true);
        const afterEnrollment = await coach.get(
            `/api/lesson-enrollments/${otherEnrollmentA}`,
        );
        expect(afterEnrollment.status()).toBe(200);
        expect((await jsonDoc(afterEnrollment)).status).toBe("assigned");

        const changeWaitlist = await member.patch(
            `/api/lesson-enrollments/${otherWaitlistB}`,
            { data: { status: "assigned" } },
        );
        expect(refused(changeWaitlist.status())).toBe(true);

        const otherTrackingBefore = await jsonDoc(
            await coach.get(`/api/lesson-exercise-tracking/${otherTrackingId}`),
        );
        const changeTracking = await member.patch(
            `/api/lesson-exercise-tracking/${otherTrackingId}`,
            { data: { workoutBlocks: [] } },
        );
        expect(
            refused(changeTracking.status()),
            `PATCH other exercise log -> ${changeTracking.status()}`,
        ).toBe(true);
        const deleteTracking = await member.delete(
            `/api/lesson-exercise-tracking/${otherTrackingId}`,
        );
        expect(
            refused(deleteTracking.status()),
            `DELETE other exercise log -> ${deleteTracking.status()}`,
        ).toBe(true);
        const otherTrackingAfter = await jsonDoc(
            await coach.get(`/api/lesson-exercise-tracking/${otherTrackingId}`),
        );
        expect(relationId(otherTrackingAfter.user)).toBe(otherUser);
        expect(otherTrackingAfter.workoutBlocks).toEqual(
            otherTrackingBefore.workoutBlocks,
        );

        // --- The coach sees the same data, so it really was there. ---
        const coachEnrollments = await listJson(
            coach,
            `/api/lesson-enrollments?where[lesson][equals]=${lessonA}&limit=100&depth=2`,
        );
        const coachOtherEnrollment = coachEnrollments.docs.find(
            (doc) => doc.id === otherEnrollmentA,
        );
        expect(
            coachOtherEnrollment,
            "coach sees the other enrollment",
        ).toBeTruthy();
        const coachEnrollmentUser = (coachOtherEnrollment?.user ?? null) as {
            name?: string;
        } | null;
        expect(coachEnrollmentUser?.name).toContain(otherFirstName);
        expect(coachEnrollmentUser?.name).toContain(otherLastName);

        const coachRegistrations = await listJson(
            coach,
            `/api/event-registrations?where[event][equals]=${eventId}&limit=100&depth=0`,
        );
        const guestDoc = coachRegistrations.docs.find(
            (doc) => doc.id === guestRegistration,
        );
        expect(guestDoc?.guestFirstName).toBe(guestFirstName);
        expect(guestDoc?.guestLastName).toBe(guestLastName);
        expect(guestDoc?.guestEmail).toBe(guestEmail);
        const otherRegistrationDoc = coachRegistrations.docs.find(
            (doc) => doc.id === otherRegistration,
        );
        expect(relationId(otherRegistrationDoc?.user)).toBe(otherUser);

        const coachTracking = await trackingOf(lessonA);
        expect(coachTracking.map((doc) => doc.id)).toContain(otherTrackingId);

        const coachProgramEnrollments = await listJson(
            coach,
            `/api/program-enrollments?where[program][equals]=${programId}&limit=100&depth=0`,
        );
        expect(coachProgramEnrollments.docs.map((doc) => doc.id)).toContain(
            otherProgramEnrollment,
        );

        const coachOtherUser = await coach.get(`/api/users/${otherUser}`);
        expect(coachOtherUser.status()).toBe(200);
        expect((await jsonDoc(coachOtherUser)).email).toBe(otherEmail);

        // --- GraphQL applies the same rules, when it is enabled. ---
        const probe = await member.post("/api/graphql", {
            data: { query: "{ __typename }" },
        });
        const probeBody = probe.ok()
            ? ((await probe.json()) as GraphQlResult)
            : null;
        const graphQlEnabled =
            probe.ok() && probeBody?.data?.__typename === "Query";

        if (graphQlEnabled) {
            const gql = async (query: string): Promise<GraphQlResult> => {
                const res = await member.post("/api/graphql", {
                    data: { query },
                });
                expect(res.ok(), "POST /api/graphql").toBeTruthy();

                return (await res.json()) as GraphQlResult;
            };
            const docsOf = (result: GraphQlResult, field: string) => {
                const value = result.data?.[field] as
                    | { docs?: Array<{ id: number }> }
                    | null
                    | undefined;

                return value?.docs ?? [];
            };

            const otherEnrollmentList = await gql(
                `{ LessonEnrollments(where: { id: { equals: ${otherEnrollmentA} } }, limit: 100) { docs { id } } }`,
            );
            expect(docsOf(otherEnrollmentList, "LessonEnrollments")).toEqual(
                [],
            );

            const lessonEnrollments = await gql(
                `{ LessonEnrollments(where: { lesson: { equals: ${lessonA} } }, limit: 100) { docs { id } } }`,
            );
            expect(
                docsOf(lessonEnrollments, "LessonEnrollments").map(
                    (doc) => doc.id,
                ),
            ).toEqual([ownEnrollmentA]);

            const waitlistEnrollments = await gql(
                `{ LessonEnrollments(where: { lesson: { equals: ${lessonB} } }, limit: 100) { docs { id } } }`,
            );
            expect(
                docsOf(waitlistEnrollments, "LessonEnrollments").map(
                    (doc) => doc.id,
                ),
            ).toEqual([ownEnrollmentB]);

            const otherUserEnrollments = await gql(
                `{ LessonEnrollments(where: { user: { equals: ${otherUser} } }, limit: 100) { docs { id } } }`,
            );
            expect(docsOf(otherUserEnrollments, "LessonEnrollments")).toEqual(
                [],
            );

            const otherEnrollmentById = await gql(
                `{ LessonEnrollment(id: ${otherEnrollmentA}) { id } }`,
            );
            expect(
                otherEnrollmentById.data?.LessonEnrollment ?? null,
            ).toBeNull();

            const ownEnrollmentById = await gql(
                `{ LessonEnrollment(id: ${ownEnrollmentA}) { id } }`,
            );
            expect(ownEnrollmentById.data?.LessonEnrollment).toEqual({
                id: ownEnrollmentA,
            });

            const otherRegistrationList = await gql(
                `{ EventRegistrations(where: { id: { equals: ${otherRegistration} } }, limit: 100) { docs { id } } }`,
            );
            expect(docsOf(otherRegistrationList, "EventRegistrations")).toEqual(
                [],
            );

            const eventRegistrations = await gql(
                `{ EventRegistrations(where: { event: { equals: ${eventId} } }, limit: 100) { docs { id } } }`,
            );
            expect(
                docsOf(eventRegistrations, "EventRegistrations").map(
                    (doc) => doc.id,
                ),
            ).toEqual([ownRegistration]);

            const otherUserRegistrations = await gql(
                `{ EventRegistrations(where: { user: { equals: ${otherUser} } }, limit: 100) { docs { id } } }`,
            );
            expect(
                docsOf(otherUserRegistrations, "EventRegistrations"),
            ).toEqual([]);

            const guestRegistrations = await gql(
                `{ EventRegistrations(where: { guestEmail: { equals: "${guestEmail}" } }, limit: 100) { docs { id } } }`,
            );
            expect(docsOf(guestRegistrations, "EventRegistrations")).toEqual(
                [],
            );

            for (const id of [otherRegistration, guestRegistration]) {
                const byId = await gql(
                    `{ EventRegistration(id: ${id}) { id } }`,
                );

                expect(byId.data?.EventRegistration ?? null).toBeNull();
            }

            const ownRegistrationById = await gql(
                `{ EventRegistration(id: ${ownRegistration}) { id } }`,
            );
            expect(ownRegistrationById.data?.EventRegistration).toEqual({
                id: ownRegistration,
            });
        }

        // --- The rendered pages as the member carry none of the other names. ---
        for (const path of [
            "/dashboard/lessen",
            `/dashboard/lessen/${lessonA}`,
            `/dashboard/lessen/${lessonB}`,
        ]) {
            const res = await member.get(path);
            expect(res.ok(), `GET ${path} as member`).toBeTruthy();
            const html = await res.text();
            for (const secret of secrets) {
                expect(html, `${path} contains ${secret}`).not.toContain(
                    secret,
                );
            }
        }
    } finally {
        await cleanup();
        await coach.dispose();
        await member.dispose();
        await admin.dispose();
    }
});

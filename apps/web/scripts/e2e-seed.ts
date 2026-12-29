/**
 * Seeds the users the Playwright auth tests log in with, and writes a fresh reset-password token
 * and the tokens of two older logins to E2E_STATE_FILE. Run by e2e/global-setup.ts through `payload run`; not meant to be run by hand.
 *
 * Only touches the `e2e-*@sportlab.test` accounts: creates them, or resets their password, roles,
 * status and lockout. Refuses to run against a database that isn't on this machine unless
 * E2E_ALLOW_REMOTE_DB=true.
 */
import { writeFile } from "node:fs/promises";
import { getPayload } from "payload";
import configPromise from "../src/payload.config";
import { RolesEnum } from "../src/collections/Users/roles";
import { createEventCancelToken } from "../src/utilities/eventRegistration";

const stateFile = process.env.E2E_STATE_FILE;
const password = process.env.E2E_PASSWORD;

if (!stateFile || !password) {
    throw new Error("E2E_STATE_FILE and E2E_PASSWORD must be set.");
}

const databaseHost = (() => {
    try {
        return new URL(process.env.DATABASE_URL ?? "").hostname;
    } catch {
        return "";
    }
})();

if (
    !["localhost", "127.0.0.1", "::1"].includes(databaseHost) &&
    process.env.E2E_ALLOW_REMOTE_DB !== "true"
) {
    throw new Error(
        `Refusing to seed e2e users into the database on "${databaseHost || "unknown"}". ` +
            "Point DATABASE_URL at a local database, or set E2E_ALLOW_REMOTE_DB=true.",
    );
}

/** Keep in sync with e2e/fixtures.ts. */
const USERS = [
    {
        email: "e2e-member@sportlab.test",
        firstName: "Eva",
        roles: [RolesEnum.USER],
    },
    {
        email: "e2e-coach@sportlab.test",
        firstName: "Cas",
        roles: [RolesEnum.COACH],
    },
    {
        email: "e2e-admin@sportlab.test",
        firstName: "Ada",
        roles: [RolesEnum.ADMIN],
    },
    {
        email: "e2e-reset@sportlab.test",
        firstName: "Rik",
        roles: [RolesEnum.USER],
    },
];

const payload = await getPayload({ config: configPromise });
const context = { disableRevalidate: true };

for (const { email, firstName, roles } of USERS) {
    const data = {
        email,
        firstName,
        lastName: "E2E",
        roles,
        status: "active" as const,
        language: "nl" as const,
        password,
        loginAttempts: 0,
        lockUntil: null,
    };

    const { docs } = await payload.find({
        collection: "users",
        where: { email: { equals: email } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
    });

    if (docs[0]) {
        await payload.update({
            collection: "users",
            id: docs[0].id,
            data,
            overrideAccess: true,
            context,
        });
    } else {
        await payload.create({
            collection: "users",
            data,
            overrideAccess: true,
            context,
        });
    }
}

// A reset-password token without sending mail, for the reset-password tests.
const resetToken = await payload.forgotPassword({
    collection: "users",
    data: { email: "e2e-reset@sportlab.test" },
    disableEmail: true,
    context,
});

// Payload ignores a new request shortly after the previous one: let the tests ask for an email.
await payload.db.updateMany({
    collection: "users",
    where: { email: { in: USERS.map(({ email }) => email) } },
    data: { resetPasswordRequestedAt: null },
});

// Tokens that are still valid, of logins from 13 hours ago: past the limit for coaches, not for
// members.
const oldTokens: Record<string, string> = {};

for (const name of ["coach", "member"]) {
    const email = `e2e-${name}@sportlab.test`;
    const { token } = await payload.login({
        collection: "users",
        data: { email, password },
    });
    const { id, sid } = JSON.parse(
        Buffer.from(token!.split(".")[1]!, "base64url").toString("utf8"),
    ) as { id: number; sid: string };
    const stored = await payload.db.findOne<{
        id: number;
        sessions: Array<{ id: string; createdAt: string; expiresAt: string }>;
    }>({ collection: "users", where: { id: { equals: id } } });

    await payload.db.updateOne({
        collection: "users",
        id,
        data: {
            sessions: stored!.sessions.map((session) =>
                session.id === sid
                    ? {
                          ...session,
                          expiresAt: new Date(
                              new Date(session.expiresAt).getTime() -
                                  13 * 60 * 60 * 1000,
                          ).toISOString(),
                      }
                    : session,
            ),
        },
    });
    oldTokens[name] = token!;
}

// A future published event with one registered guest, and the cancel token of that
// registration, for the cancel-link tests. Reset on every run.
const cancelEventSlug = "e2e-afmeld-evenement";
const cancelGuestEmail = "e2e-cancel@sportlab.test";
const { docs: cancelEvents } = await payload.find({
    collection: "events",
    where: { slug: { equals: cancelEventSlug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
});
const cancelEventData = {
    title: "E2E afmeld-evenement",
    eventType: "special" as const,
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    location: "Testlocatie",
    signupEnabled: true,
    slug: cancelEventSlug,
    _status: "published" as const,
};
const cancelEvent = cancelEvents[0]
    ? await payload.update({
          collection: "events",
          id: cancelEvents[0].id,
          data: cancelEventData,
          overrideAccess: true,
          context,
      })
    : await payload.create({
          collection: "events",
          data: cancelEventData,
          overrideAccess: true,
          context,
      });

const { docs: cancelRegistrations } = await payload.find({
    collection: "event-registrations",
    where: {
        and: [
            { event: { equals: cancelEvent.id } },
            { guestEmail: { equals: cancelGuestEmail } },
        ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
});
const cancelRegistrationData = {
    event: cancelEvent.id,
    guestFirstName: "Gast",
    guestLastName: "Afmelden",
    guestEmail: cancelGuestEmail,
    guestPhone: null,
    status: "registered" as const,
    anonymizedAt: null,
};
const cancelRegistration = cancelRegistrations[0]
    ? await payload.update({
          collection: "event-registrations",
          id: cancelRegistrations[0].id,
          data: cancelRegistrationData,
          overrideAccess: true,
          context,
      })
    : await payload.create({
          collection: "event-registrations",
          data: cancelRegistrationData,
          overrideAccess: true,
          context,
      });

const eventCancel = {
    eventId: cancelEvent.id,
    registrationId: cancelRegistration.id,
    token: createEventCancelToken(cancelRegistration.id),
};

// A draft event with a scheduled publish that is due, and a scheduled unpublish for tomorrow. New
// on every run, so a page cached in an earlier run can't influence the test.
const scheduledTitle = "E2E gepland evenement";
const { docs: oldScheduledEvents } = await payload.find({
    collection: "events",
    where: { title: { equals: scheduledTitle } },
    draft: true,
    depth: 0,
    joins: false,
    pagination: false,
    overrideAccess: true,
});

for (const { id } of oldScheduledEvents) {
    await payload.delete({
        collection: "payload-jobs",
        where: { "input.doc.value": { equals: String(id) } },
        overrideAccess: true,
    });
    await payload.delete({
        collection: "events",
        id,
        overrideAccess: true,
        context,
    });
}

const scheduledEvent = await payload.create({
    collection: "events",
    data: {
        ...cancelEventData,
        title: scheduledTitle,
        slug: `e2e-gepland-${Date.now()}`,
        _status: "draft",
    },
    draft: true,
    overrideAccess: true,
    context,
});

for (const { type, waitUntil } of [
    { type: "publish" as const, waitUntil: Date.now() - 60 * 1000 },
    { type: "unpublish" as const, waitUntil: Date.now() + 24 * 60 * 60 * 1000 },
]) {
    await payload.jobs.queue({
        task: "schedulePublish",
        input: {
            type,
            doc: { relationTo: "events", value: scheduledEvent.id },
        },
        waitUntil: new Date(waitUntil),
    });
}

await writeFile(
    stateFile,
    JSON.stringify(
        {
            resetToken,
            oldTokens,
            eventCancel,
            scheduledEventSlug: scheduledEvent.slug,
        },
        null,
        2,
    ),
);
console.log(`Seeded ${USERS.length} e2e users.`);
process.exit(0);

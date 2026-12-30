# @sportlab/web

The Sportlab Groningen website: Next.js 16 with Payload CMS 3 on Postgres. This app serves:

| Area                             | Route group             | Styling                                                                            |
| -------------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| Public website                   | `src/app/(frontend)`    | `sportlab-theme.css` + legacy `globals.css`, migrated block by block later         |
| Gym TV screens                   | `src/app/(frontend)/tv` | Same theme, always dark, 1920×1080                                                 |
| Member zone ("ledenomgeving")    | `src/app/(dashboard)`   | Moves to the generated `theme.css` from `@sportlab/design-tokens` (light and dark) |
| Payload admin + REST/GraphQL API | `src/app/(payload)`     | Payload's own UI                                                                   |

The Payload API is also the backend for the mobile app (`apps/mobile`): the same `users` collection and auth, and the same collections.

## Development

From the repo root:

```bash
pnpm i
pnpm web payload:generate   # types, DB schema, import map
pnpm dev                    # next dev for this app
```

The env files live in this folder: copy `.env.example` to `.env.local` (and `.env.production.local` for `pnpm web dev:prod`).

Migrations are created with `pnpm web exec payload migrate:create <name>`, and `pnpm dev` applies them. Never run `payload migrate` locally: see the root `AGENTS.md`.

After a schema change, run `pnpm generate:schema-doc` from the root. It writes `docs/data-schema.md` at the repo root.

### Emails

Locally, [Mailpit](https://mailpit.axllent.org) catches every email so nothing reaches a real inbox. On macOS, install it with Homebrew:

```bash
brew install mailpit
mailpit
```

On any system with Docker (Linux, Windows, macOS):

```bash
docker run -d --name mailpit -p 127.0.0.1:1025:1025 -p 127.0.0.1:8025:8025 axllent/mailpit:v1.35.1
docker stop mailpit    # and `docker start mailpit` to use it again
```

The inbox is on http://localhost:8025.

Set `SMTP_HOST=localhost` and `SMTP_PORT=1025` in your env file and restart the server. During development `SMTP_HOST` wins over Resend. In production a configured Resend always wins. With neither, Payload writes emails to the console.

The templates are in `src/emails/` and follow the **Email** component of the design system:

- `layout.ts` is the shared header, card and footer. `blocks.ts` has the content blocks (button, detail list, notes). Build a new email from those.
- `tokens.ts` repeats the colours of the design tokens, because mail clients can't read our CSS. Update it when a token changes.
- The footer shows the address and the Instagram and Facebook links from the Organization settings in the CMS, and leaves out what isn't filled in. It also invites people to reply, so `EMAIL_FROM_ADDRESS` has to be an inbox that someone reads.
- Every email gets a plain-text version automatically (`plainText.ts`).

## End-to-end tests

Playwright tests for the member zone's authentication live in `e2e/`: login, "Ingelogd blijven" and session lifetimes (30 days, 12 hours for coaches and editors, 2 hours for admins), logout, protected routes, navigation and the 404 page, wachtwoord vergeten, account activeren, reset-password, the auth hardening (unlock, inactive accounts, password length, current password when changing it, limits per IP address, uniform login errors, MCP keys, the first-user endpoint), waitlist credits, the booking rules, the event waitlist, the Overzicht page, the Lessen page and the lesson page, the Events page with the event and program pages, the Voortgang page with measurements and logbook, the Ik page with subscription, credit history (with earlier plans) and password change, the exercise log, what members can and can't see of other participants, the light and dark theme and the language switch.

```bash
pnpm web exec playwright install chromium   # once
pnpm web test:e2e                           # or test:e2e:ui to watch them
```

- They need the local Postgres from `.env`/`.env.local`. If a dev server is running on port 3000 they use it, otherwise they start `next dev` and stop it afterwards.
- Before every run, `scripts/e2e-seed.ts` creates or resets four test accounts (`e2e-member`, `e2e-coach`, `e2e-admin`, `e2e-reset`, all `@sportlab.test`). It refuses a database that isn't on this machine unless `E2E_ALLOW_REMOTE_DB=true`. Set `E2E_BASE_URL` to test another server.
- No real mail is sent: the server the tests start sends to Mailpit (see [Emails](#emails)), and the tests that follow a link from an email read it there. Without Mailpit those tests are skipped locally; in CI they fail. If the tests use a server that is already running, it needs `SMTP_HOST` itself. `MAILPIT_URL` overrides `http://localhost:8025`.
- On GitHub they run for every pull request that touches the web app (`.github/workflows/e2e.yml`), against a **production build** (`next build` without a database, like the Docker image, then `next start`) and a throwaway Postgres. Payload runs the real migrations on that empty database, so a schema change without a migration fails the PR. When the tests fail, the HTML report and traces are attached to the run as `playwright-report`.
- To reproduce CI locally, against an empty local database (never your dev database: the migrations run on it):

    ```bash
    createdb sportlab_e2e_ci
    DATABASE_URL="" PAYLOAD_SECRET="" pnpm exec turbo run build --filter=@sportlab/web   # from the repo root
    E2E_SERVER=start DATABASE_URL=postgres://localhost:5432/sportlab_e2e_ci PAYLOAD_SECRET=e2e pnpm web test:e2e
    dropdb sportlab_e2e_ci
    ```

## Event sign-ups and guest data

Events can be signed up for on the website when `signupEnabled` is set. The public API lives under `/api/event-signup`:

| Endpoint                             | Purpose                                                                                                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/event-signup/{eventId}`    | State of sign-up (`disabled`, `notOpenYet`, `open`, `full`, `closed`), capacity and spots left, and the signed-in member's registration. 404 for unknown or unpublished events. |
| `POST /api/event-signup/{eventId}`   | Sign up: `{}` for a signed-in member, or `{ firstName, lastName, email }` plus the `x-turnstile-token` header for a guest. Answers 400, 409 when full or 429 when rate limited. |
| `DELETE /api/event-signup/{eventId}` | A signed-in member cancels their own registration.                                                                                                                              |
| `POST /api/event-signup/cancel`      | Cancels with `{ id, token }` from the link in the confirmation email.                                                                                                           |

The confirmation email links to `/event-afmelden#id=<registrationId>&token=<token>`. The token sits in the URL fragment, so it never reaches server logs or analytics. Guests' contact details are kept for at most 90 days after the event ends; `POST /api/anonymize-event-guests` wipes them (first name becomes "Gast", last name and email become empty, `anonymizedAt` is set) and returns `{ ok, anonymized }`. It is idempotent.

When a published event with a capacity is full, signed-in members can join its waitlist: never guests, and only while sign-up is otherwise possible. A spot that frees up (a cancellation, a deleted registration, more capacity, sign-up that opens again) is offered to the first member waiting: they get an email, and the spot is reserved for them — the event stays full for everyone else — until they confirm it with the ordinary sign-up or let it go. Members join and leave through the member-zone actions in `src/actions/EventRegistrationActions.ts` (`joinEventWaitlist`, `leaveEventWaitlist`, `registerForEvent`, which also confirms an offered spot, and `cancelEventRegistration`); there is no REST endpoint for it. Staff can put any member on the waitlist from the CMS at any time. `waitlistedAt` keeps the order of the queue, `waitlistNotifiedAt` marks an offered spot, and both count as taken. Deleting an event deletes its registrations without offering spots; deleting a user still frees their spot.

When a published event is marked as moved or cancelled, everyone who is registered gets an email. The server sends them in the background, one by one because of Resend's rate limit, and logs how many it sent. Emails that are still waiting are lost if the server restarts.

The job is one of the [scheduled jobs](#scheduled-jobs).

## Scheduled jobs

The app doesn't start these itself. Set `CRON_SECRET` and let your host (a scheduled task) or an external cron call them:

| How often    | Request                            | What it does                                                        |
| ------------ | ---------------------------------- | ------------------------------------------------------------------- |
| Every minute | `GET /api/payload-jobs/run`        | Publishes and unpublishes the pages, posts and events that are due. |
| Daily        | `POST /api/anonymize-event-guests` | Wipes the contact details of guests 90 days after the event.        |

```bash
curl -fsS https://sportlabgroningen.nl/api/payload-jobs/run -H "Authorization: Bearer $CRON_SECRET"
curl -fsS -X POST https://sportlabgroningen.nl/api/anonymize-event-guests -H "Authorization: Bearer $CRON_SECRET"
```

Both also accept an admin session. Locally, call them yourself to test something that is scheduled. Something that is already due when the job runs, for example after downtime, is still published.

## Build and deploy

`Dockerfile` here is built with the **repo root** as the build context:

```bash
docker build -f apps/web/Dockerfile .
```

`next.config.ts` sets `outputFileTracingRoot` to the repo root, so the standalone server ends up at `apps/web/server.js` inside the image. CI (`.github/workflows/docker-image.yml`) builds and pushes the image to GHCR, then triggers a deploy.

For a new, empty production database, set `ALLOW_FIRST_USER_REGISTRATION=true` while you create the first admin at `/admin`, and remove it afterwards. Without it, creating the first user is refused, so nobody else can claim the site.

Use `/api/health` as the container's health check. It only says that the server runs, so a database outage doesn't take the container out of service. Point uptime monitoring at `/api/health/db`: it answers 503 when the database doesn't respond or every connection is taken.

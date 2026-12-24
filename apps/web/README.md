# @sportlab/web

The Sportlab Groningen website: Next.js 16 with Payload CMS 3 on Postgres. This app serves:

| Area                             | Route group             | Styling                                                                        |
| -------------------------------- | ----------------------- | ------------------------------------------------------------------------------ |
| Public website                   | `src/app/(frontend)`    | `sportlab-theme.css` + legacy `globals.css`, migrated block by block later     |
| Gym TV screens                   | `src/app/(frontend)/tv` | Same theme, always dark, 1920×1080                                             |
| Member zone ("ledenomgeving")    | `src/app/(dashboard)`   | Moves to the generated `theme.css` from `@sportlab/design-tokens` (light only) |
| Payload admin + REST/GraphQL API | `src/app/(payload)`     | Payload's own UI                                                               |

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

## End-to-end tests

Playwright tests for the member zone's authentication live in `e2e/`: login, "Ingelogd blijven" and session lifetimes (30 days, 12 hours for coaches and editors, 2 hours for admins), logout, protected routes and navigation, wachtwoord vergeten, account activeren, reset-password, the auth hardening (unlock, inactive accounts, password length, current password when changing it, limits per IP address, uniform login errors, MCP keys, the first-user endpoint), waitlist credits, the booking rules, the light and dark theme and the language switch.

```bash
pnpm web exec playwright install chromium   # once
pnpm web test:e2e                           # or test:e2e:ui to watch them
```

- They need the local Postgres from `.env`/`.env.local`. If a dev server is running on port 3000 they use it, otherwise they start `next dev` and stop it afterwards.
- Before every run, `scripts/e2e-seed.ts` creates or resets four test accounts (`e2e-member`, `e2e-coach`, `e2e-admin`, `e2e-reset`, all `@sportlab.test`). It refuses a database that isn't on this machine unless `E2E_ALLOW_REMOTE_DB=true`. Set `E2E_BASE_URL` to test another server.
- No mail is sent: without a Resend key Payload writes emails to the console, and the reset token comes from the seed.
- On GitHub they run for every pull request that touches the web app (`.github/workflows/e2e.yml`), against a **production build** (`next build` without a database, like the Docker image, then `next start`) and a throwaway Postgres. Payload runs the real migrations on that empty database, so a schema change without a migration fails the PR. When the tests fail, the HTML report and traces are attached to the run as `playwright-report`.
- To reproduce CI locally, against an empty local database (never your dev database: the migrations run on it):

    ```bash
    createdb sportlab_e2e_ci
    DATABASE_URL="" PAYLOAD_SECRET="" pnpm exec turbo run build --filter=@sportlab/web   # from the repo root
    E2E_SERVER=start DATABASE_URL=postgres://localhost:5432/sportlab_e2e_ci PAYLOAD_SECRET=e2e pnpm web test:e2e
    dropdb sportlab_e2e_ci
    ```

## Build and deploy

`Dockerfile` here is built with the **repo root** as the build context:

```bash
docker build -f apps/web/Dockerfile .
```

`next.config.ts` sets `outputFileTracingRoot` to the repo root, so the standalone server ends up at `apps/web/server.js` inside the image. CI (`.github/workflows/docker-image.yml`) builds and pushes the image to GHCR, then triggers Coolify.

For a new, empty production database, set `ALLOW_FIRST_USER_REGISTRATION=true` while you create the first admin at `/admin`, and remove it afterwards. Without it, creating the first user is refused, so nobody else can claim the site.

Coolify checks `/api/health`, which only says that the server runs, so a database outage doesn't take the container out of service. Point uptime monitoring at `/api/health/db`: it answers 503 when the database doesn't respond or every connection is taken.

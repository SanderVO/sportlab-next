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

## Build and deploy

`Dockerfile` here is built with the **repo root** as the build context:

```bash
docker build -f apps/web/Dockerfile .
```

`next.config.ts` sets `outputFileTracingRoot` to the repo root, so the standalone server ends up at `apps/web/server.js` inside the image. CI (`.github/workflows/docker-image.yml`) builds and pushes the image to GHCR, then triggers Coolify.

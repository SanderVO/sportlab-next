# Sportlab

The Sportlab Groningen monorepo: the website with the Payload CMS, and the member app ("ledenomgeving") for the web, iOS and Android. It is a pnpm workspace that uses Turborepo.

## Layout

| Path                                                         | What                                                                                                                                                                   | Status                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| [`apps/web`](apps/web/README.md)                             | Next.js 16 + Payload CMS: the public website, the `/tv` gym screens, the Payload admin and API, and the web member zone. Built as a Docker image and runs on Postgres. | Live                          |
| [`apps/mobile`](apps/mobile/README.md)                       | Expo (React Native) app for iOS and Android: the member zone for members and coaches.                                                                                  | Planned                       |
| [`packages/design-tokens`](packages/design-tokens/README.md) | The One More Reason design tokens (`tokens.json` from the design system), and the generated `theme.css` (web) and `native.ts` (React Native).                          | Ready, not used by an app yet |
| [`packages/api`](packages/api/README.md)                     | Payload types and a typed API client, shared by the web member zone and the app.                                                                                       | Planned                       |
| [`docs/`](docs)                                              | The design system snapshot (READMEs only), the generated data schema and older style notes.                                                                            |                               |

```
apps/
  web/                 Next.js + Payload
  mobile/              Expo app (not scaffolded yet)
packages/
  design-tokens/       tokens.json + generated theme.css / native.ts
  api/                 shared Payload types + API client (not created yet)
docs/
  design-system/       READMEs snapshot of the design system artifact
  data-schema.md       generated from the Payload config
```

The rules for AI and humans changing the UI are in [AGENTS.md](AGENTS.md).

## Development

Requires Node 24+ and pnpm 10.

```bash
pnpm i
pnpm web payload:generate   # Payload types, DB schema and import map
pnpm dev                    # runs apps/web
```

The env files (`.env.local`, `.env.production.local`, …) live in `apps/web/`. Use `apps/web/.env.example` as the template.

Useful commands from the repo root:

| Command                             | What                                                        |
| ----------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                          | Dev server for `apps/web`                                   |
| `pnpm build`                        | Builds every workspace (Turborepo)                          |
| `pnpm typecheck`                    | Type-checks every workspace                                 |
| `pnpm lint` / `pnpm lint:fix`       | Lints the repo with oxlint (also reports TypeScript errors) |
| `pnpm format` / `pnpm format:check` | Formats the repo with oxfmt                                 |
| `pnpm web <script>`                 | Runs a script in `apps/web`, e.g. `pnpm web dev:prod`       |
| `pnpm generate:schema-doc`          | Regenerates `docs/data-schema.md` from the Payload config   |

## Linting, formatting and type checking

[Oxc](https://oxc.rs) handles all three: `oxlint` lints and type-checks (`typeCheck` is on in `.oxlintrc.json`), `oxfmt` formats. Both configs live at the repo root and cover every workspace. They are also registered as Turborepo root tasks, so `pnpm exec turbo run lint format:check` runs both in parallel and caches the result.

The code style follows the [Google TypeScript Style Guide](https://ts.dev/style/), with the exceptions in [AGENTS.md](AGENTS.md#typescript-style). `.github/workflows/lint.yml` runs `pnpm lint` and `pnpm format:check` on every pull request.

## Deployment

GitHub Actions builds `apps/web/Dockerfile` with the **repo root as the build context**, pushes it to GHCR and triggers a deploy. It only runs when something that ends up in the web image changes, so changes to `apps/mobile` or `docs` don't deploy.

If your host builds from the repository instead of pulling the GHCR image, set the build context to the repo root and the Dockerfile to `apps/web/Dockerfile`.

The image uses `turbo prune` to keep only `@sportlab/web` and the workspace packages it depends on. The server starts with `node apps/web/server.js`.

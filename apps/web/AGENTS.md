# AGENTS: apps/web

Next.js 16 + Payload CMS. The repo-wide rules (design system, styling tracks, schema publishing, migrations) are in the [root AGENTS.md](../../AGENTS.md). Read it first.

- Run commands from this folder, or from the root with `pnpm web <script>`.
- The public website (`src/app/(frontend)`) and `/tv` use `src/app/(frontend)/sportlab-theme.css` and the legacy `globals.css`.
- The member zone (`src/app/(dashboard)`) uses the generated `theme.css` from `@sportlab/design-tokens`, light and dark by the device's setting, through `src/app/(dashboard)/member-zone.css`. Never import the public website's `globals.css` or `sportlab-theme.css` there. It must match the app and follow the same component READMEs; shared parts (AuthShell, fields, buttons, MemberNav) live in `src/components/MemberZone/`.
- After changing login, sessions, password flows or the member-zone routes, run `pnpm web test:e2e` (see the README) and keep `e2e/` in step.
- Server-only code (Payload, `payload.config.ts`, DB access) must never be imported by anything under `packages/`: the app consumes those packages too.

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS

This repository's styling follows the **One More Reason** design system for Sportlab Groningen.

## Repo layout

A pnpm workspace with Turborepo. Each project has its own `README.md`, and `AGENTS.md` where it needs extra rules. Read the project's file before working in it.

- [apps/web](apps/web/README.md): Next.js 16 + Payload CMS. The public website, `/tv`, the Payload admin/API and the web member zone. Next.js-specific rules are in [apps/web/AGENTS.md](apps/web/AGENTS.md).
- [apps/mobile](apps/mobile/README.md): Expo (React Native) app for iOS and Android, the member zone for members and coaches. Not scaffolded yet.
- [packages/design-tokens](packages/design-tokens/README.md): `tokens.json` from the design system, the single source for the new theme.
- [packages/i18n](packages/i18n/README.md): Dutch and English interface texts of the member zone and the app. Never hard-code those texts in a component.
- [packages/api](packages/api/README.md): shared Payload types and API client. Not created yet.

Run workspace scripts from the root with `pnpm --filter <name> <script>` (`pnpm web <script>` for `apps/web`).

## TypeScript style

New and changed code follows the [Google TypeScript Style Guide](https://ts.dev/style/). Where it conflicts with this file, oxlint, oxfmt or a framework (Next.js, Payload, React), those win. oxlint enforces what a tool can check (`.oxlintrc.json`); these rules need your judgement:

- `UpperCamelCase` for types, interfaces, enums and React components. `lowerCamelCase` for variables, parameters, functions and properties. `CONSTANT_CASE` only for module-level constants and enum values.
- Treat acronyms as words: `loadHttpUrl`, not `loadHTTPURL`. Names a platform or library defines stay as they are.
- No `_` prefix or suffix, and no `I` prefix on interfaces.
- Use descriptive names that a new reader understands. No unclear abbreviations.
- Use named exports, except where Next.js, Payload or a config file needs a default export.
- Avoid non-null assertions (`!`): check the value instead. If one is really needed, say why in a comment.
- Never edit generated files (migrations, `payload-types.ts`, `importMap.js`) to match the style.
- Apply this to code you add or change. Don't rename or restyle existing code as a side effect.

Before finishing, run `pnpm lint` and `pnpm format:check` from the root. Both must pass, and your change must not add lint warnings. Don't disable a rule to get there without saying so.

## Two styling tracks

| Surface | Theme | Notes |
|---|---|---|
| Public website (`apps/web`, `(frontend)`) and `/tv` | [sportlab-theme.css](<apps/web/src/app/(frontend)/sportlab-theme.css>) + legacy [globals.css](<apps/web/src/app/(frontend)/globals.css>) | Stays as it is for now. It moves to the generated theme block by block later. Don't migrate it as a side effect of other work. |
| Web member zone (`apps/web`, `(dashboard)`) and the app (`apps/mobile`) | [packages/design-tokens](packages/design-tokens/README.md) (generated `theme.css` / `native.ts`) | **Light and dark**, following the device's setting. Use the themed tokens (`surface-*`, `on-inverse`, `text-*`, `line`), never `ink`, `white` or `warm-white` on a ground that changes with the theme (see "Dark theme" in the design system README). The web member zone and the app look the same and follow the same component READMEs. |

## Source of truth

- The design system artifact on claude.ai is the visual authority: https://claude.ai/code/artifact/b85d45fc-1044-491b-ab0c-827f00966109
- [docs/design-system/](docs/design-system/SNAPSHOT.md) is a read-only snapshot of the artifact's READMEs, for tools that can't open it (OpenCode and other LLMs). Read `docs/design-system/README.md` for the brand rules and `docs/design-system/components/<Name>/README.md` per component before writing UI. The snapshot version is in [docs/design-system/SNAPSHOT.md](docs/design-system/SNAPSHOT.md). Never edit the snapshot by hand.
- If you can read the artifact (Claude Code, Claude on the web), read it instead of the snapshot: it is newer if they differ. Compare its `project/design-system.json` `lastChange.at` with the snapshot's, and if the snapshot is behind, refresh it (steps in `SNAPSHOT.md`) and flag that `packages/design-tokens/tokens.json` and `sportlab-theme.css` may need a token update.
- If neither can be read, say so and flag that the result is unverified. The snapshot has the READMEs only, no `preview.html` files: they don't render outside the artifact and use `sl-*` / `app-*` classes that aren't in this repo.
- [packages/design-tokens/tokens.json](packages/design-tokens/tokens.json) is the artifact's `tokens.json`, copied as-is, with its version stamp in `design-system.json` next to it. It is the source for the generated web `theme.css` and React Native `native.ts` used by the member zone and the app. Never edit it by hand: refresh it from the artifact.
- [sportlab-theme.css](<apps/web/src/app/(frontend)/sportlab-theme.css>) is the public website's hand-maintained Tailwind snapshot of the same tokens (see its header for the `lastChange.at` it matches). When the artifact's tokens change, update it by hand too, until the website has moved to the generated theme.
- [docs/style-guide.md](docs/style-guide.md) predates the design system. If it conflicts with the artifact, the artifact wins.

## Styling rules for AI-generated UI changes

1. **Use the tokens.** Never hard-code hex values, font sizes or spacing that exist as tokens. Colour utilities (`bg-ink`, `text-cta`, `bg-surface-card`, `text-text-on-panel-muted`, `border-line-tv`, `bg-orange-300`), spacing (`p-space-24`, `gap-tv-gap`), radii (`rounded-card`, `rounded-tv`, `rounded-pill`), fonts (`font-display`, `font-sans`, `font-label`, `font-wordmark`) and type styles (`type-tv-body`, `type-display-l`, `type-eyebrow`) live in the theme for the surface you are working on (see "Two styling tracks"). If something is missing, propose adding it to the design system instead of inventing a value.
2. **Start from the design system's component.** Recreate it in React (or React Native) with Tailwind utilities and the tokens, following its README (and its `preview.html` when you can open the artifact). The `sl-*` / `tv-*` / `app-*` / `web-*` classes the READMEs mention are not in this repo: map them to the tokens instead of using the class names.
3. **Orange rule.** `cta` (#e8842b) is only for buttons and links, with `on-cta` (ink) text, never white. The one exception is `/tv`, which uses the orange family (`orange-200/300/700` and the ember glows) for details and keeps solid `cta` for the single action and the main block.
4. **Fonts.**
   - Anton (`font-display`) is for display text and is always uppercase.
   - Poppins (`font-sans`) is for body text, warm headings and buttons.
   - Archivo (`font-label`) is for spaced-caps labels and section titles.
   - Bebas Neue (`font-wordmark`, `type-wordmark`) is only for the wordmark (`SPORTLAB`, 400, 0.13em tracking), matched to the logo image.
   - Never mix the roles.
5. **Contrast.** Every text/background pair must meet WCAG AA. Use `text-*` tokens on light grounds and `text-on-panel-*` tokens on dark.
6. **Focus.** Use the `focus-ring` outline: 2px on the web, 6px with a 6px offset on TV (`.tv-focusable`). In the app, rely on the platform focus and set accessibility roles and labels.
7. **Content stays as entered.** Content comes from Payload as written: Dutch UI copy in sentence case, English UPPERCASE campaign lines in Anton.
8. **No drop shadows, extra icon sets or emoji**, per the design system README.
9. **Keep changes minimal and intentional.** Favour consistency over novelty.

### `/tv` screens

- 1920×1080 and always dark: `.tv-screen.sl-dark`.
- Keep content inside the `tv-safe-x` / `tv-safe-y` safe area, and nothing smaller than 24px.
- Block accents alternate `.acc-ember` / `.acc-peach`, with `.acc-cta` for the main block.
- The current timer station is a `sand` fill.
- If content doesn't fit, split it over pages or columns instead of shrinking the type.

### Legacy tokens

[apps/web/src/app/(frontend)/globals.css](<apps/web/src/app/(frontend)/globals.css>) still carries tokens from before the design system, used by existing pages and components:

- `cta-dark` (hover state of `bg-cta` buttons)
- the `font-sl-*` families (Montserrat, Open Sans, Bebas, plus Anton, Archivo and Poppins aliases)
- the Montserrat body font and the charcoal page background

Don't use these in new design-system UI, and never in the member zone or the app. On the public website, keep them until the block you are working on is migrated.

## Data schema in the design system

The design system carries the Payload data schema as `project/data-schema.md`, so new pages are designed around real fields. The repo copy is [docs/data-schema.md](docs/data-schema.md), generated from the Payload config (never edit it by hand).

On **every schema change** (a collection or global added, removed or renamed; a field added, removed or changed; a `payload.config.ts` collection list change), before finishing:

1. Run `pnpm generate:schema-doc` (from the root) and include the updated `docs/data-schema.md` in the diff.
2. Publish it to the design system: read `project/data-schema.md` from the artifact (so you build on the live version), copy `docs/data-schema.md` over it under a scratch folder as `project/data-schema.md`, and publish with the Artifact tool (`url`: the design system artifact, `root`: that folder, `file_path`: the absolute path of the copy). Send only this file. Leave `project/design-system.json` alone: its `lastChange.at` is the token version that `packages/design-tokens` and `sportlab-theme.css` snapshot, and a schema change is not a token change.
3. If the artifact can't be written, say so and flag that the design system's schema is out of date.

### Migrations

- Never apply migrations locally. Do not run `payload migrate`, `payload migrate:fresh`, `payload migrate:down`, `payload migrate:reset` or `payload migrate:refresh`; `pnpm dev` applies pending migrations during local development.
- To add a migration, generate it with `pnpm web exec payload migrate:create <name>` (this only writes the migration files), then commit the `.ts`, its `.json` snapshot and the updated `apps/web/src/migrations-postgres/index.ts`. Let the dev server apply it.

## Workflow

- Before changing styling, read the design system README and the relevant component README (from the artifact, or from `docs/design-system/` when you can't open it).
- On the web, prefer the existing breakpoints in [apps/web/src/cssVariables.js](apps/web/src/cssVariables.js).
- Before finishing, grep your diff for raw hex codes and px font sizes that should be tokens, check orange usage and contrast, and on `/tv` check 1920×1080 for overflow and text under 24px. For the member zone and app, check a small phone width (360pt) as well.
- Mention which design-system version (`lastChange.at`, from the artifact or the snapshot) you built against, and which of the two it came from.

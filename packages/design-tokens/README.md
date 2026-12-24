# @sportlab/design-tokens

The tokens of the **One More Reason** design system, the single source for the new theme. The web member zone (`apps/web`, `(dashboard)`) and the app (`apps/mobile`) use it. The public website moves to it later.

## What is in here

| File                                        | What                                                                                                                        | Edited by                                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `tokens.json`                               | The artifact's `tokens.json`, copied as-is: colours (with light/dark values), type, spacing and radius                      | Refresh from the artifact, never by hand |
| `design-system.json`                        | The artifact's version stamp (`lastChange.at`)                                                                              | Refresh from the artifact                |
| `fonts/` _(planned)_                        | Anton, Poppins, Archivo and Bebas Neue `.ttf` files, shared by `next/font/local` and `expo-font`                            | Added once                               |
| `scripts/build.ts`                          | Generates `dist/` from `tokens.json`. No dependencies: Node 24+ runs it directly                                            | Code                                     |
| `dist/theme.css` _(generated, git-ignored)_ | Tailwind v4 `@theme` block, CSS variables and `type-*` utilities, for the web member zone and the app (NativeWind/Uniwind)  | Generated                                |
| `dist/native.ts` _(generated, git-ignored)_ | Typed token object and React Native `TextStyle`s: px values as numbers, em letter-spacing in px, one font family per weight | Generated                                |

**Only data goes in this package.** That is the tokens and the version stamp. The artifact's `preview.html` pages, `components/bundle.css` and its `sl-*` / `tv-*` / `app-*` / `web-*` classes stay out. They are HTML/CSS component recipes that React Native can't use. Each component is rebuilt per platform from its README in `docs/design-system/components/`.

**Light and dark.** `theme.css` follows the device's setting (`prefers-color-scheme`). `data-theme="light"` or `data-theme="dark"` on an element fixes the theme for it and everything inside, for example a `sand` notice that stays light. `native.ts` exports both sets as `colors.light` and `colors.dark`.

## Building and using it

```bash
pnpm --filter @sportlab/design-tokens build   # or `pnpm build` for every workspace
```

Web (Tailwind v4). `theme.css` doesn't import Tailwind itself. It reads the fonts from the `next/font` variables `--font-anton`, `--font-poppins`, `--font-archivo` and `--font-bebas`, and falls back to the plain family names:

```css
@import "tailwindcss";
@import "@sportlab/design-tokens/theme.css";
```

React Native:

```ts
import { colors, radius, spacing, type } from "@sportlab/design-tokens/native";
```

- **Font names:** `native.ts` uses the fonts' PostScript names (`Poppins-SemiBold`, `Archivo-Bold`, …). Load them in `expo-font` under those names. The weight is in the family, so don't add `fontWeight`.
- **Phone sizes:** `tokens.json` only has them in a style's `usage` note ("Phone 28px/34px.", "Mobile 56px."). The script reads them from there: `theme.css` applies them below 768px and `native.ts` always uses them. The build fails if it can't read a note that mentions a phone or mobile size, so keep that wording in the design system.
- **`dist/` is not committed**, so build this package before anything that imports from it. `pnpm dev`, `pnpm build`, `pnpm typecheck`, CI and the Dockerfile all do. `pnpm web <script>` skips Turborepo and doesn't. `pnpm dev` builds it once at startup, so rebuild after refreshing the tokens.

## Refreshing from the design system

The artifact can only be read with Claude Code (or Claude on the web), signed in as the owner. Ask it:

> Refresh `packages/design-tokens/tokens.json` and `design-system.json`, and the READMEs in `docs/design-system/`, from the design system artifact (no previews, no `bundle.css`). Update `lastChange.at` in `docs/design-system/SNAPSHOT.md`, then tell me whether `sportlab-theme.css` needs a token update.

Then run the build to regenerate `dist/` for both platforms.

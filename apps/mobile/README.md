# apps/mobile

The Sportlab member app for iOS and Android: the "ledenomgeving" for **members and coaches in one app**. The screens depend on the user's role. **Not scaffolded yet.** This README is the plan.

## Stack

| Concern        | Choice                                                                           | Why                                                                                                                                                                                                                                                                                                         |
| -------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework      | [Expo](https://expo.dev) (managed, Continuous Native Generation), Expo Router    | Expo is the recommended way to build React Native apps. The `ios/` and `android/` folders are generated (and git-ignored), and EAS Build/Submit handles the store builds.                                                                                                                                   |
| Architecture   | React Native New Architecture + Hermes (the default)                             | Native views, no WebView. Performance is fine for a list- and form-heavy app like this.                                                                                                                                                                                                                     |
| Styling        | Tailwind v4 for React Native: NativeWind v5 or Uniwind, decided at scaffold time | Lets the app use the same `theme.css` and the same class vocabulary as the web member zone (`bg-surface-card`, `rounded-card`, `font-display`). NativeWind v5 was still a release candidate at the time of writing, so check its status first. If neither fits, fall back to `StyleSheet` with `native.ts`. |
| Tokens         | `@sportlab/design-tokens` (`theme.css` + `native.ts`)                            | One source with the web. Light and dark: set `userInterfaceStyle: "automatic"` and pick `colors[useColorScheme()]` from `native.ts`, with light as the fallback.                                                                                                                                            |
| Fonts          | Anton, Poppins, Archivo, Bebas Neue via `expo-font`                              | Loaded from `packages/design-tokens/fonts/`. React Native needs one family name per weight.                                                                                                                                                                                                                 |
| API + auth     | `@sportlab/api` against the Payload REST API                                     | Same `users` auth as the website. The JWT is kept in `expo-secure-store`.                                                                                                                                                                                                                                   |
| Data + offline | TanStack Query with a persisted cache                                            | The schedule and your own bookings stay readable offline. Mutations (booking, cancelling) need a connection.                                                                                                                                                                                                |
| Languages      | `use-intl` with `@sportlab/i18n`                                                 | The same Dutch and English texts and hooks as the web member zone (next-intl). See [packages/i18n](../../packages/i18n/README.md).                                                                                                                                                                          |
| Push           | `expo-notifications` + Expo push service                                         | Needs a device-token collection and send hooks in Payload (see below).                                                                                                                                                                                                                                      |

## MVP scope

- Log in, forgot password (Payload auth)
- **Members:** home (`MemberHomeApp`), lessons and booking (`MemberLessonsApp`, `WeekStrip`, `LessonRow`, `NextLesson`), cancelling (`CancelLessonSheet`), waitlist (`WaitlistNotice`), credits (`Credits`), progress (`ProgressStats`)
- **Coaches:** `CoachHome`, `CoachLesson`, `AttendanceList`, `CoachMembers`, `CoachMember`, `CoachNotes`
- Push notifications (e.g. a waitlist spot opens, a lesson is cancelled, a reminder)
- Offline schedule (read-only)
- Not in the MVP: payments

The screens and components come from the design system: the artifact (with mobile previews) is the authority. The READMEs are in [`docs/design-system/components/`](../../docs/design-system/components). See the root [AGENTS.md](../../AGENTS.md) for the styling rules.

## Backend work this needs in `apps/web`

These are schema changes, so follow the root `AGENTS.md`: migration, `docs/data-schema.md`, publish to the design system.

- A `push-tokens` collection (user, Expo push token, platform, last seen) plus hooks that send pushes (waitlist promotion, lesson cancelled).
- Check that the CORS/CSRF settings and token expiry in `payload.config.ts` work for a native client that uses `Authorization: JWT …` instead of cookies.

## Planned layout

```
apps/mobile/
  app/                 Expo Router routes: (auth)/, (member)/, (coach)/
  components/          React Native versions of the design-system components
  lib/                 auth/session, query client, push registration
  app.config.ts
  package.json         name: @sportlab/mobile
```

## Scaffolding (later)

```bash
cd apps && pnpm create expo-app mobile --template default
```

Then rename the package to `@sportlab/mobile`, add `@sportlab/design-tokens`, `@sportlab/i18n` and `@sportlab/api` as `workspace:*` dependencies, and run `pnpm i` from the root. Expo's own pnpm-monorepo guide covers the Metro setup. The React version follows the Expo SDK and may differ from `apps/web`.

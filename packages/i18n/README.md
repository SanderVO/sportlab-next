# @sportlab/i18n

The interface texts of the member zone (`apps/web`, `(dashboard)`) and the app (`apps/mobile`), in Dutch and English. Not for content: lessons, programs and events come from Payload.

| File           | What                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------- |
| `src/nl.ts`    | Dutch, and the source of the keys and variables                                               |
| `src/en.ts`    | English (British). Typechecking fails when a key is missing                                   |
| `src/index.ts` | Both languages as `messages`, plus the language list, `Intl` locales and time zone they share |

Plain TypeScript without dependencies or a build step. It must run in React Native too, so no `apps/web` code, Payload or Node built-ins.

## Adding a text

1. Add it to `nl.ts`, in the namespace of its screen (`login`, `me`, …) or in `common`.
2. Add the same key to `en.ts`.
3. Use it: `const t = useTranslations("login"); t("title")`. In async server components: `await getTranslations("login")`.

- Messages use ICU syntax: `{name}`, `{count, plural, one {# plek} other {# plekken}}`, and `<link>…</link>` with `t.rich`.
- Write whole sentences. Don't build them from translated parts.
- Format dates and numbers with `useFormatter`/`getFormatter`, not with a hard-coded locale.
- `server` holds what the server answers to members. `apps/web/src/utilities/messages.ts` fills those in itself, so only plain `{variables}` there.
- Campaign lines ("One more reason", "To keep going.") are English in both languages and stay out of these files.

## Which language

1. Signed in: `users.language`, also for coaches and admins. The CMS has its own language (Payload's `payload-lng` cookie).
2. Signed out: the last choice on this device, on the web the `sportlab-language` cookie.
3. Otherwise Dutch. The browser's or phone's language is ignored on purpose.

A language chosen while signed out is saved on the account when someone signs in on that device, so the login screen and the member zone don't differ. Without a choice, the account's language stays.

The web reads this in `apps/web/src/i18n/memberLanguage.ts`. The language is not in the URL. `LanguageSwitch` changes it on the login screens and under _Ik_.

## In the app

Use [`use-intl`](https://next-intl.dev/docs/environments/core-library), the core of next-intl with the same hooks. Wrap the app in `IntlProvider` with `locale`, `messages` and `timeZone` from this package, and declare `AppConfig` for `use-intl` like `apps/web/src/i18n/types.d.ts` does for next-intl. Check that Hermes has `Intl.PluralRules` (plurals fail without it) and `Intl.RelativeTimeFormat`, and load the FormatJS polyfills if not.

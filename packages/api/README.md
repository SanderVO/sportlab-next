# packages/api (planned)

`@sportlab/api`: the typed client the web member zone and the app use to talk to Payload. **Not created yet.**

## Plan

- **Types:** point `typescript.outputFile` in `apps/web/src/payload.config.ts` at `packages/api/src/payload-types.ts`, so both apps share the generated `payload-types.ts` without importing `payload` itself.
- **Client:** a small `fetch` wrapper for the Payload REST API (`/api/<collection>`), plus the custom endpoints the member zone needs (booking, cancelling, waitlist). It must have no server-only dependencies and run in React Native and the browser.
- **Auth:** the existing `users` collection. `POST /api/users/login` returns a JWT. The app sends it as `Authorization: JWT <token>`, stores it in `expo-secure-store` and renews it with `POST /api/users/refresh-token`. The web member zone keeps using the Payload cookie.
- **Validation:** shared `zod` schemas for forms and responses where useful.
- **Queries:** TanStack Query keys and hooks shared by the web member zone and the app, if both end up using TanStack Query.

Rule: nothing in `packages/` may import `apps/web` code, Payload server packages or Node built-ins.

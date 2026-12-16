# Sportlab

A website for Sportlab Groningen made in Next 16 and PayloadCMS. It is built as a Docker image (see `Dockerfile`) and runs on Postgres.

## Development

Before you begin, you must generate some schema's and type files for correct typehinting. To do this, run the following command:

```bash
pnpm payload:generate
```

After that, you should make a `.env.local` and a `.env.production.local` file with env variables.

Then, to run the development server locally, run the following commands:

```bash
pnpm i
pnpm dev
```

To run a production build version of the application locally, run the following command:

```bash
pnpm dev:prod
```

## Linting, formatting and type checking

[Oxc](https://oxc.rs) handles all three. `oxlint` also reports TypeScript errors, so there is no separate `tsc` step.

```bash
pnpm lint          # lint + type check
pnpm lint:fix
pnpm format
pnpm format:check
```

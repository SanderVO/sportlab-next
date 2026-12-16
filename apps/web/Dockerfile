# syntax=docker/dockerfile:1

ARG NODE_VERSION=26.13.1-slim

FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /app
# Node 25+ no longer ships corepack, so install pnpm through npm instead.
RUN npm install -g pnpm@10.6.3

# Build context is the repo root (a pnpm workspace). `turbo prune` keeps only @sportlab/web
# and the workspace packages it depends on, plus a lockfile trimmed to match.
FROM base AS pruner
# Keep in step with the turbo version in pnpm-lock.yaml, so prune reads the lockfile the same way.
ARG TURBO_VERSION=2.11.14
RUN npm install -g turbo@${TURBO_VERSION}
COPY . .
RUN turbo prune @sportlab/web --docker

FROM base AS builder
COPY --from=pruner /app/out/json/ ./
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ ./
ENV NEXT_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1
# Public values are inlined into the bundle at build time; not secrets.
ARG NEXT_PUBLIC_SERVER_URL
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ARG NEXT_PUBLIC_GTM_ID
# The trailing "..." also builds the workspace packages the web app depends on, before it.
RUN pnpm --filter "@sportlab/web..." build

FROM node:${NODE_VERSION} AS runner
WORKDIR /app

# Coolify's healthcheck runs curl inside the container; the slim image doesn't ship it.
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# outputFileTracingRoot is the repo root, so the standalone server sits at apps/web/server.js.
COPY --from=builder --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
RUN mkdir -p apps/web/.next/cache && chown node:node apps/web/.next/cache

USER node
EXPOSE 3000

CMD ["node", "apps/web/server.js"]

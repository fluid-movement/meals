# syntax=docker/dockerfile:1

# Node 24 LTS, pinned (better-sqlite3 prebuilt binaries exist for it; see the stack decision).
ARG NODE_IMAGE=node:24.24.0-bookworm-slim
ARG PNPM_VERSION=12.30.1

# ---- base: Node + pnpm (installed explicitly, no corepack) ----
FROM ${NODE_IMAGE} AS base
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /app

# ---- build: full install, `vite build` (no env and no DB needed) ----
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

# ---- deps: production node_modules only (better-sqlite3 native binary for this image) ----
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

# ---- cli: esbuild bundle of the user-management CLI (runtime deps stay external) ----
FROM build AS cli
RUN pnpm run build:cli

# ---- runtime ----
FROM ${NODE_IMAGE} AS runtime
# BODY_SIZE_LIMIT: adapter-node's request body cap (default 512K) must sit above the 5 MB
# import limit, which the import endpoint enforces itself.
ENV NODE_ENV=production \
	PORT=3000 \
	BODY_SIZE_LIMIT=6M \
	DATA_DIR=/data \
	MIGRATIONS_DIR=/app/drizzle
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./package.json
COPY drizzle ./drizzle
COPY --from=cli /app/dist/cli.js ./dist/cli.js
# `docker exec <container> cli ...`
RUN printf '#!/bin/sh\nexec node /app/dist/cli.js "$@"\n' > /usr/local/bin/cli && chmod +x /usr/local/bin/cli
# A named volume mounted at /data inherits this ownership on first use (no VOLUME directive).
RUN mkdir -p /data && chown node:node /data
EXPOSE 3000
USER node
CMD ["node", "build"]

# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS builder
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
RUN npm ci

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN npm run build --workspace=@utsavly/shared \
  && npx prisma generate --schema=apps/api/prisma/schema.prisma \
  && npm run build --workspace=@utsavly/api

FROM builder AS prod-deps
RUN npm prune --omit=dev \
  && rm -rf \
    node_modules/@playwright \
    node_modules/playwright \
    node_modules/playwright-core \
    node_modules/next \
    node_modules/@next \
    node_modules/@swc \
    node_modules/lucide-react \
    node_modules/react \
    node_modules/react-dom \
    node_modules/@tanstack \
    node_modules/react-hook-form \
    node_modules/@hookform \
    node_modules/tailwind-merge \
    node_modules/clsx \
  && mkdir -p /app/apps/api/node_modules

FROM node:22-bookworm-slim AS runner
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /app/apps/api/uploads \
  && chown -R node:node /app

ENV NODE_ENV=production
ENV PORT=4000

COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node --from=prod-deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --chown=node:node --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --chown=node:node --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --chown=node:node --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --chown=node:node --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --chown=node:node --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --chown=node:node --from=builder /app/apps/api/dist ./apps/api/dist
COPY --chown=node:node --from=builder /app/apps/api/assets ./apps/api/assets
COPY --chown=node:node --from=builder /app/apps/api/prisma/schema.prisma ./apps/api/prisma/schema.prisma
COPY --chown=node:node --from=builder /app/apps/api/prisma/migrations ./apps/api/prisma/migrations

WORKDIR /app/apps/api
USER node

EXPOSE 4000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/v1/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/src/main.js"]

# Separate lean one-off migrator target (adds only Prisma CLI from builder on top of runner)
FROM runner AS migrator
WORKDIR /app
COPY --chown=node:node --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --chown=node:node --from=builder /app/node_modules/.bin/prisma ./node_modules/.bin/prisma
USER node
CMD ["npx", "--no-install", "prisma", "migrate", "deploy", "--schema=apps/api/prisma/schema.prisma"]

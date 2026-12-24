# syntax=docker/dockerfile:1.7
# Production image for mnajafi.com (Next.js standalone + Payload on Postgres).
# Built on the server by deploy/update.sh. The build pre-renders pages from the CMS, so it reaches the
# database over the host network; DATABASE_URL / PAYLOAD_SECRET / NEXT_PUBLIC_SERVER_URL come in as a
# BuildKit secret (never build args), so they stay out of the image. Payload runs pending migrations on start.

FROM node:24-alpine AS base
RUN apk add --no-cache libc6-compat && corepack enable

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=secret,id=buildenv,required=true \
  set -a && . /run/secrets/buildenv && set +a && pnpm build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 MEDIA_DIR=/app/media
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs \
  && mkdir -p .next media && chown nextjs:nodejs .next media
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=10s --start-period=60s --retries=4 \
  CMD wget -q --spider http://127.0.0.1:3000/ || exit 1
CMD ["node", "server.js"]

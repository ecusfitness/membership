FROM node:20-alpine AS base
RUN npm install -g pnpm@9.14.2 --prefer-offline 2>/dev/null || npm install -g pnpm@9.14.2

# ── deps — cached until lockfile changes ──────────────────────────────────────
FROM base AS deps
WORKDIR /repo
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/shared/package.json         ./packages/shared/
COPY apps/platform-service/package.json   ./apps/platform-service/
COPY apps/member-service/package.json     ./apps/member-service/
COPY apps/membership-service/package.json ./apps/membership-service/
COPY apps/integration-mywellness/package.json ./apps/integration-mywellness/
COPY apps/admin-ui/package.json           ./apps/admin-ui/
RUN pnpm install --frozen-lockfile

# ── builder ───────────────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /repo
COPY --from=deps /repo/node_modules          ./node_modules
COPY --from=deps /repo/apps/admin-ui/node_modules ./apps/admin-ui/node_modules
COPY packages/ ./packages/
COPY apps/admin-ui/ ./apps/admin-ui/
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @membership/admin-ui build && \
    cd apps/admin-ui/.next/standalone && \
    rm -rf node_modules && \
    npm install --omit=dev --ignore-scripts

# ── runner ────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser  --system --uid 1001 nextjs

# Standalone output is flat: server.js + .next/ at the root (not apps/admin-ui/)
COPY --from=builder --chown=nextjs:nodejs /repo/apps/admin-ui/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /repo/apps/admin-ui/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /repo/apps/admin-ui/public ./public

USER nextjs
EXPOSE 3004
ENV PORT=3004
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]

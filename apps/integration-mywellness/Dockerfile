FROM node:20-alpine
WORKDIR /repo
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@9.14.2 --prefer-offline 2>/dev/null || npm install -g pnpm@9.14.2

# Copy manifest files only — pnpm install layer is cached until lockfile changes
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json      ./packages/shared/
COPY apps/platform-service/package.json  ./apps/platform-service/
COPY apps/member-service/package.json    ./apps/member-service/
COPY apps/membership-service/package.json ./apps/membership-service/
COPY apps/integration-mywellness/package.json ./apps/integration-mywellness/
COPY apps/admin-ui/package.json          ./apps/admin-ui/

RUN pnpm install --frozen-lockfile

# Copy source — only invalidates the build step, not the install step
COPY packages/shared/ ./packages/shared/
COPY apps/integration-mywellness/ ./apps/integration-mywellness/

RUN pnpm --filter @membership/shared build && \
    pnpm --filter @membership/integration-mywellness exec nest build

WORKDIR /repo/apps/integration-mywellness
EXPOSE 3003
CMD ["node", "dist/main.js"]

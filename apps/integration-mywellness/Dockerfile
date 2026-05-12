FROM node:20-alpine
WORKDIR /repo
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.14.2 --activate
COPY . .
RUN pnpm install && pnpm --filter @membership/shared build && pnpm --filter @membership/integration-mywellness exec nest build
WORKDIR /repo/apps/integration-mywellness
EXPOSE 3003
CMD ["node", "dist/main.js"]

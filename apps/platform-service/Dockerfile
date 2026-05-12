FROM node:20-alpine
WORKDIR /repo
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.14.2 --activate
COPY . .
RUN pnpm install && pnpm --filter @membership/shared build && pnpm --filter @membership/platform-service exec nest build
WORKDIR /repo/apps/platform-service
EXPOSE 3000
CMD ["node", "dist/main.js"]

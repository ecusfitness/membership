FROM node:20-alpine
WORKDIR /repo
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.14.2 --activate
COPY . .
RUN pnpm install && pnpm --filter @membership/shared build && pnpm --filter @membership/membership-service exec nest build
WORKDIR /repo/apps/membership-service
EXPOSE 3002
CMD ["node", "dist/main.js"]

FROM node:20-alpine AS base
RUN npm install -g pnpm@9

FROM base AS deps
WORKDIR /app
COPY pnpm-workspace.yaml package.json ./
COPY packages/logger/package.json ./packages/logger/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY services/campaign-service/package.json ./services/campaign-service/
RUN pnpm install --frozen-lockfile

FROM deps AS builder
COPY packages/logger ./packages/logger
COPY packages/shared-config ./packages/shared-config
COPY packages/shared-types ./packages/shared-types
COPY services/campaign-service ./services/campaign-service
RUN pnpm --filter @reachforge/logger build
RUN pnpm --filter @reachforge/shared-config build
RUN pnpm --filter @reachforge/shared-types build
RUN pnpm --filter @reachforge/campaign-service build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/services/campaign-service/dist ./dist
COPY --from=builder /app/services/campaign-service/package.json .
COPY --from=builder /app/services/campaign-service/prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 3002
CMD ["node", "dist/index.js"]

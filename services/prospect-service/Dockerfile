FROM node:20-alpine AS base
RUN npm install -g pnpm@9

FROM base AS deps
WORKDIR /app
COPY pnpm-workspace.yaml package.json ./
COPY packages/logger/package.json ./packages/logger/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY services/prospect-service/package.json ./services/prospect-service/
RUN pnpm install --frozen-lockfile

FROM deps AS builder
COPY packages/logger ./packages/logger
COPY packages/shared-config ./packages/shared-config
COPY packages/shared-types ./packages/shared-types
COPY services/prospect-service ./services/prospect-service
RUN pnpm --filter @reachforge/logger build
RUN pnpm --filter @reachforge/shared-config build
RUN pnpm --filter @reachforge/shared-types build
RUN pnpm --filter @reachforge/prospect-service build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/services/prospect-service/dist ./dist
COPY --from=builder /app/services/prospect-service/package.json .
COPY --from=builder /app/services/prospect-service/prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 3001
CMD ["node", "dist/index.js"]

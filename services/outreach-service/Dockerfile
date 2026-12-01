FROM node:20-alpine AS base
RUN npm install -g pnpm@9

FROM base AS deps
WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/logger/package.json ./packages/logger/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY services/outreach-service/package.json ./services/outreach-service/
RUN pnpm install --frozen-lockfile

FROM deps AS builder
COPY packages/logger ./packages/logger
COPY packages/shared-config ./packages/shared-config
COPY packages/shared-types ./packages/shared-types
COPY contracts/events ./contracts/events
COPY services/outreach-service ./services/outreach-service
RUN pnpm --filter @reachforge/logger build
RUN pnpm --filter @reachforge/shared-config build
RUN pnpm --filter @reachforge/shared-types build
RUN pnpm --filter @reachforge/outreach-service db:generate
RUN pnpm --filter @reachforge/outreach-service build
# tsconfig rootDir "../.." outputs to dist/services/outreach-service/src/
# copy the Prisma generated files there so ./generated/prisma resolves correctly
RUN cp -r /app/services/outreach-service/dist/generated/. \
    /app/services/outreach-service/dist/services/outreach-service/src/generated/
RUN pnpm --filter @reachforge/outreach-service deploy --prod /deploy

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl
COPY --from=builder /deploy/node_modules ./node_modules
COPY --from=builder /app/services/outreach-service/dist ./dist
COPY --from=builder /app/services/outreach-service/package.json .
COPY --from=builder /app/services/outreach-service/prisma ./prisma
EXPOSE 3004
CMD ["node", "dist/services/outreach-service/src/index.js"]

FROM node:20-alpine AS base
RUN npm install -g pnpm@9

FROM base AS deps
WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/logger/package.json ./packages/logger/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY services/campaign-service/package.json ./services/campaign-service/
RUN pnpm install --frozen-lockfile

FROM deps AS builder
COPY packages/logger ./packages/logger
COPY packages/shared-config ./packages/shared-config
COPY packages/shared-types ./packages/shared-types
COPY contracts/events ./contracts/events
COPY contracts/proto ./contracts/proto
COPY services/campaign-service ./services/campaign-service
RUN pnpm --filter @reachforge/logger build
RUN pnpm --filter @reachforge/shared-config build
RUN pnpm --filter @reachforge/shared-types build
RUN pnpm --filter @reachforge/campaign-service db:generate
RUN pnpm --filter @reachforge/campaign-service build
# tsconfig rootDir "../.." outputs to dist/services/campaign-service/src/
# copy the Prisma generated files there so ./generated/prisma resolves correctly
RUN cp -r /app/services/campaign-service/dist/generated/. \
    /app/services/campaign-service/dist/services/campaign-service/src/generated/
RUN pnpm --filter @reachforge/campaign-service deploy --prod /deploy

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl
COPY --from=builder /deploy/node_modules ./node_modules
COPY --from=builder /app/services/campaign-service/dist ./dist
COPY --from=builder /app/services/campaign-service/package.json .
COPY --from=builder /app/services/campaign-service/prisma ./prisma
# rootDir "../.." puts grpc client at dist/services/campaign-service/src/grpc/
# so ../../../../contracts/proto resolves to /app/dist/contracts/proto
COPY --from=builder /app/contracts/proto ./dist/contracts/proto
EXPOSE 3002
CMD ["node", "dist/services/campaign-service/src/index.js"]

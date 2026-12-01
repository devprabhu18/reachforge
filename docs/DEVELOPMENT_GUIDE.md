# Development Guide

## Prerequisites

| Tool | Version | Installation |
|---|---|---|
| Node.js | ≥ 20 | https://nodejs.org or `nvm install 20` |
| pnpm | ≥ 9 | `npm install -g pnpm@9` |
| Docker Desktop | Latest | https://www.docker.com/products/docker-desktop |

## First-time setup

```bash
# 1. Clone the repository
git clone <repo-url>
cd reachforge

# 2. Copy and review environment variables
cp .env.example .env

# 3. Install all dependencies
pnpm install

# 4. Start infrastructure (PostgreSQL × 4, RabbitMQ, Mailpit, NGINX)
pnpm infra:up

# 5. Wait ~15 seconds for databases to become ready, then initialise schemas
./scripts/init-dbs.sh

# 6. Start the frontend
pnpm dev:web
# → http://localhost:3000

# 7. Start backend services (in a second terminal)
pnpm dev:services
```

## Useful commands

| Command | Description |
|---|---|
| `pnpm install` | Install all workspace dependencies |
| `pnpm dev:web` | Start the Next.js frontend |
| `pnpm dev:services` | Start all four services with hot reload |
| `pnpm infra:up` | Start Docker Compose infrastructure |
| `pnpm infra:down` | Stop Docker Compose infrastructure |
| `pnpm infra:reset` | Destroy volumes and restart fresh |
| `pnpm infra:logs` | Follow all container logs |
| `pnpm build` | Build all packages, services, and frontend |
| `pnpm test` | Run all test suites |
| `pnpm lint` | Lint all packages |
| `pnpm type-check` | Type-check all packages |
| `./scripts/health-check.sh` | Verify all service health endpoints |
| `./scripts/init-dbs.sh` | Push Prisma schemas to all databases |

## Infrastructure dashboards

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| NGINX gateway | http://localhost:8080 |
| RabbitMQ management | http://localhost:15672 (user: `reachforge`, password: see `.env`) |
| Mailpit web UI | http://localhost:8025 |

## Working on a single service

```bash
# Start just one service (from repo root)
pnpm --filter @reachforge/prospect-service dev

# Run tests for one service
pnpm --filter @reachforge/campaign-service test

# Build one service
pnpm --filter @reachforge/template-service build

# Push DB schema for one service
pnpm --filter @reachforge/prospect-service db:push
```

## Shared package changes

When editing `packages/logger`, `packages/shared-types`, or `packages/shared-config`:

1. Make your changes.
2. Rebuild the package: `pnpm --filter @reachforge/logger build`
3. Services using ts-node-dev will pick up the new `.d.ts` on next restart.
4. Notify teammates — shared package changes affect all services.

## Code style

- TypeScript strict mode is enabled everywhere.
- Use named exports. Avoid default exports except in Next.js page/layout files.
- No `any` without a justified comment.
- Format with Prettier (add `prettier` to devDependencies if not already present).
- Log with the shared `@reachforge/logger` package — never `console.log` in service code.
- Never log passwords, tokens, or database URLs.

## Adding a new endpoint (example: Prospect Service)

1. Add the route handler in `services/prospect-service/src/routes/prospects.ts`.
2. Register it in `src/index.ts`.
3. Add a Supertest integration test.
4. Update the service README with the new endpoint.
5. Open a PR targeting `main` with the `prospect-service` label.

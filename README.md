# ReachForge

**Find prospects. Build relationships. Manage outreach.**

ReachForge is a microservices-based B2B Lead and Outreach Management Platform built as a university Scalable Services assignment.

---

## Architecture

Four independently deployable Express TypeScript services sit behind an NGINX API gateway.

```
Browser → Next.js (3000) → NGINX (8080) → Services (3001–3004)
                                            ├── Prospect Service  → prospect_db  (5432)
                                            ├── Campaign Service  → campaign_db  (5433)
                                            ├── Template Service  → template_db  (5434)
                                            └── Outreach Service  → outreach_db  (5435)
                                                     │
                                               RabbitMQ (5672) ←→ Mailpit (1025)
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full diagram.

---

## Quick start

### Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9 (`npm install -g pnpm@9`)
- Docker Desktop

### Start

```bash
# Install all dependencies
pnpm install

# Copy environment variables
cp .env.example .env

# Start infrastructure (databases, RabbitMQ, Mailpit, NGINX)
pnpm infra:up

# Wait ~15 seconds, then initialise database schemas
./scripts/init-dbs.sh

# Start backend services (hot reload)
pnpm dev:services

# Start frontend (separate terminal)
pnpm dev:web
```

### URLs

| URL | Description |
|---|---|
| http://localhost:3000 | Frontend dashboard |
| http://localhost:8080/api/v1/prospects/health | Prospect Service via NGINX |
| http://localhost:8080/api/v1/campaigns/health | Campaign Service via NGINX |
| http://localhost:8080/api/v1/templates/health | Template Service via NGINX |
| http://localhost:8080/api/v1/outreach/health | Outreach Service via NGINX |
| http://localhost:3001/health | Prospect Service direct |
| http://localhost:3002/health | Campaign Service direct |
| http://localhost:3003/health | Template Service direct |
| http://localhost:3004/health | Outreach Service direct |
| http://localhost:15672 | RabbitMQ management (`reachforge` / see `.env`) |
| http://localhost:8025 | Mailpit email UI |

---

## Useful commands

```bash
pnpm install          # Install all workspace dependencies
pnpm infra:up         # Start Docker Compose infrastructure
pnpm infra:down       # Stop infrastructure
pnpm infra:reset      # Destroy volumes and restart clean
pnpm infra:logs       # Follow container logs
pnpm dev:web          # Start frontend
pnpm dev:services     # Start all backend services
pnpm build            # Build everything
pnpm test             # Run all tests
pnpm lint             # Lint all packages
./scripts/health-check.sh   # Verify service health endpoints
./scripts/init-dbs.sh       # Initialise database schemas
```

---

## Repository structure

```
reachforge/
  apps/
    web/                  Next.js frontend
  services/
    prospect-service/     Prospect domain
    campaign-service/     Campaign domain
    template-service/     Template domain
    outreach-service/     Outreach domain
  packages/
    logger/               Shared structured logger
    shared-types/         Shared TypeScript interfaces
    shared-config/        Environment variable helpers
  contracts/
    proto/                Protocol Buffer definitions (Milestone 2+)
    events/               RabbitMQ event schemas (Milestone 3+)
  infrastructure/
    nginx/                NGINX configuration
    rabbitmq/             RabbitMQ notes
    mailpit/              Mailpit notes
  k8s/                    Kubernetes manifests (Milestone 4+)
  scripts/                Helper scripts
  docs/                   Architecture and team documentation
  docker-compose.yml
  pnpm-workspace.yaml
  .env.example
```

---

## Documentation

| Document | Description |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture and diagrams |
| [docs/SERVICE_CATALOG.md](docs/SERVICE_CATALOG.md) | Service registry |
| [docs/COMMUNICATION_MATRIX.md](docs/COMMUNICATION_MATRIX.md) | Service-to-service communication |
| [docs/ARCHITECTURE_DECISIONS.md](docs/ARCHITECTURE_DECISIONS.md) | Architectural decision records |
| [docs/PROJECT_ROADMAP.md](docs/PROJECT_ROADMAP.md) | Milestone plan |
| [docs/DEVELOPMENT_GUIDE.md](docs/DEVELOPMENT_GUIDE.md) | Developer setup and conventions |
| [docs/BRANCHING_STRATEGY.md](docs/BRANCHING_STRATEGY.md) | Git workflow |
| [docs/TEAM_CONTRIBUTIONS.md](docs/TEAM_CONTRIBUTIONS.md) | Service ownership |

---

## Status

**Milestone 1 — Foundation.** All service skeletons operational. Infrastructure configured. Data models are placeholders; business logic begins in Milestone 2.

---

See [COPYRIGHT.md](COPYRIGHT.md) for copyright and license information.

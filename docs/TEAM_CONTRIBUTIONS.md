# Team Contributions

## Service Ownership

| Developer | Primary Ownership | Secondary |
|---|---|---|
| Developer 1 | Campaign Service | Architecture integration, gRPC (M2), circuit breaker (M4) |
| Developer 2 | Prospect Service | Frontend — Prospects module |
| Developer 3 | Template Service, Outreach Service | RabbitMQ integration (M3) |

## Milestone 1 Contributions

| Component | Owner |
|---|---|
| Monorepo scaffold | Developer 1 |
| Shared packages (logger, shared-types, shared-config) | Developer 1 |
| Prospect Service skeleton | Developer 2 |
| Campaign Service skeleton | Developer 1 |
| Template Service skeleton | Developer 3 |
| Outreach Service skeleton | Developer 3 |
| Docker Compose + infrastructure | Developer 1 |
| NGINX configuration | Developer 1 |
| Next.js frontend shell | Developer 2 |
| Architecture documentation | Developer 1 |

## Shared Responsibilities

- Contract changes in `contracts/proto/` and `contracts/events/` require review from all three developers.
- Changes to `packages/shared-types/` and `packages/shared-config/` require team coordination as they affect all services.
- The root `docker-compose.yml` is owned by Developer 1 but changes should be discussed with the team.

## Communication

Coordinate via the project's issue tracker. Use pull requests for all changes. Tag the relevant service owner as reviewer.

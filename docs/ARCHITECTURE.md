# ReachForge — Architecture

## Overview

ReachForge is a microservices-based B2B Lead and Outreach Management Platform built as a university Scalable Services assignment. The system is composed of four independently deployable backend services, a Next.js frontend, and shared infrastructure.

## Diagram

```mermaid
graph TD
  Browser["Browser"] -->|HTTP| FE["Next.js Frontend\n:3000"]
  FE -->|REST /api/v1/*| NGINX["NGINX API Gateway\n:8080"]

  NGINX -->|/api/v1/prospects| PS["Prospect Service\n:3001"]
  NGINX -->|/api/v1/campaigns| CS["Campaign Service\n:3002"]
  NGINX -->|/api/v1/templates| TS["Template Service\n:3003"]
  NGINX -->|/api/v1/outreach| OS["Outreach Service\n:3004"]

  PS --- PDB[("prospect_db\nPostgreSQL :5432")]
  CS --- CDB[("campaign_db\nPostgreSQL :5433")]
  TS --- TDB[("template_db\nPostgreSQL :5434")]
  OS --- ODB[("outreach_db\nPostgreSQL :5435")]

  CS -.->|REST — planned M2| PS
  CS -.->|gRPC — planned M2| TS
  CS -.->|publish — planned M3| MQ[("RabbitMQ\n:5672")]
  MQ -.->|consume — planned M3| OS
  OS -.->|SMTP — planned M3| MP["Mailpit\n:1025"]
  OS -.->|publish result — planned M3| MQ
  MQ -.->|consume result — planned M3| CS

  style Browser fill:#e2e8f0
  style FE fill:#dbeafe
  style NGINX fill:#fef3c7
  style PS fill:#dcfce7
  style CS fill:#dcfce7
  style TS fill:#dcfce7
  style OS fill:#dcfce7
```

Solid arrows = **implemented** in Milestone 1.  
Dashed arrows = **planned** in later milestones.

## Core principles

- **Database per service** — no service may connect to another service's database.
- **Loose coupling** — services communicate via REST, gRPC or message bus only.
- **Independent deployability** — each service builds, runs and scales independently.

## Layers

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Next.js 14 App Router | User interface |
| Gateway | NGINX | Reverse proxy, routing, rate limiting (future) |
| Services | Node.js + Express | Business logic per domain |
| Persistence | PostgreSQL 16 + Prisma | Relational data, one DB per service |
| Messaging | RabbitMQ 3.13 | Async event bus between services |
| Email | Mailpit | Local SMTP trap — no real email sent |
| Monorepo | pnpm workspaces | Shared packages, consistent tooling |

## Networking

All containers join the `reachforge-net` Docker bridge network. Services reference each other by their Docker Compose service name, never by IP address.

| External port | Maps to | Purpose |
|---|---|---|
| 3000 | Next.js dev server | Frontend (local only) |
| 3001 | prospect-service | Direct access (dev) |
| 3002 | campaign-service | Direct access (dev) |
| 3003 | template-service | Direct access (dev) |
| 3004 | outreach-service | Direct access (dev) |
| 5432–5435 | PostgreSQL × 4 | Direct DB access (dev) |
| 5672 | RabbitMQ AMQP | Message bus |
| 8025 | Mailpit UI | View captured emails |
| 8080 | NGINX gateway | API gateway entry point |
| 15672 | RabbitMQ management | Admin dashboard |

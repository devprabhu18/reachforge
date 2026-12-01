# Architecture Decisions

## ADR-001 — pnpm workspaces monorepo

**Status:** Accepted  
**Date:** 2026-12  
**Context:** Three developers need to share TypeScript types, logging utilities, and configuration helpers across four services and a frontend without publishing to a registry.  
**Decision:** Use pnpm workspaces. Shared code lives in `packages/`. Services declare `workspace:*` dependencies.  
**Consequences:** All developers install with a single `pnpm install`. Local package changes are immediately visible without publishing.

---

## ADR-002 — Database per service

**Status:** Accepted  
**Date:** 2026-12  
**Context:** Each microservice must be independently deployable and must not share its data store with other services.  
**Decision:** Four separate PostgreSQL databases (one per service), each with its own credentials. No service's connection string points at another service's database.  
**Consequences:** Data is isolated. Cross-domain queries require inter-service API calls, not JOINs. Eventual consistency must be handled via events.

---

## ADR-003 — Separate PostgreSQL containers per service

**Status:** Accepted  
**Date:** 2026-12  
**Context:** One container with four logical databases vs four separate containers.  
**Decision:** Four separate PostgreSQL containers to enforce isolation at the infrastructure level in development, mirroring production intent.  
**Consequences:** Four separate port mappings (5432–5435). Docker Compose memory footprint is higher than a shared instance.

---

## ADR-004 — NGINX as API gateway

**Status:** Accepted  
**Date:** 2026-12  
**Context:** The frontend needs a single entry point to reach all backend services without hardcoding individual service ports.  
**Decision:** NGINX reverse proxy routes `/api/v1/{service-name}/*` to each upstream service by Docker Compose service name.  
**Consequences:** Frontend only needs to know one URL. Service port changes are transparent. NGINX is the natural place to add rate limiting or TLS in later milestones.

---

## ADR-005 — gRPC for Campaign → Template synchronous calls

**Status:** Planned (Milestone 2)  
**Date:** 2026-12  
**Context:** Template rendering is a synchronous dependency of campaign dispatch. We want typed, schema-enforced contracts.  
**Decision:** Campaign Service will call Template Service via gRPC with a Protocol Buffer schema stored in `contracts/proto/`.  
**Consequences:** Both services must compile from the same .proto source. The proto file becomes a shared contract managed in this repository.

---

## ADR-006 — RabbitMQ for async events

**Status:** Planned (Milestone 3)  
**Date:** 2026-12  
**Context:** Outreach dispatch is a slow, potentially failing operation. Campaign status should not block on it.  
**Decision:** Campaign Service publishes outreach requests to RabbitMQ. Outreach Service consumes them and publishes delivery results back.  
**Consequences:** Services are temporally decoupled. The system remains responsive under high outreach volume. At-least-once delivery semantics require idempotent consumers.

---

## ADR-007 — Mailpit for local email

**Status:** Accepted  
**Date:** 2026-12  
**Context:** Real email delivery requires paid APIs and risks sending mail to real addresses during development.  
**Decision:** Mailpit captures all SMTP traffic locally. No real email is sent in development.  
**Consequences:** Development and testing are safe and free. The SMTP host must be swapped for a real provider before production use.

---

## ADR-008 — TypeScript across all services and frontend

**Status:** Accepted  
**Date:** 2026-12  
**Context:** Type safety and shared interfaces are essential for a team of three working across separate services.  
**Decision:** TypeScript with strict mode for all code. Shared types live in `@reachforge/shared-types`.  
**Consequences:** Breaking API contract changes become compiler errors. Build step is required; ts-node-dev handles this transparently in development.

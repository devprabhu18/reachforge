# Project Roadmap

## Milestone 1 — Foundation (current)

**Goal:** Establish a clean, buildable monorepo that all three developers can extend independently.

- [x] Monorepo structure with pnpm workspaces
- [x] Four Express TypeScript service skeletons
- [x] Shared logger, types, and config packages
- [x] Health and readiness endpoints on all services
- [x] Four isolated PostgreSQL databases
- [x] RabbitMQ running locally
- [x] Mailpit running locally
- [x] NGINX API gateway with routing configuration
- [x] Next.js frontend with dashboard shell
- [x] Docker Compose for all infrastructure
- [x] Architecture documentation

---

## Milestone 2 — Core Business Logic

**Goal:** Implement the primary domain operations for each service.

- [ ] Prospect CRUD API
- [ ] Campaign CRUD API with status machine
- [ ] Template CRUD API
- [ ] Outreach record API
- [ ] Campaign → Prospect REST integration
- [ ] Campaign → Template gRPC integration (requires proto definitions)
- [ ] Frontend: Prospect management UI
- [ ] Frontend: Campaign management UI
- [ ] Integration tests with Supertest

---

## Milestone 3 — Async Event Bus

**Goal:** Connect services via RabbitMQ for outreach dispatch.

- [ ] RabbitMQ exchange and queue setup
- [ ] Campaign Service publishes `campaign.outreach_requested`
- [ ] Outreach Service consumes and dispatches via Mailpit
- [ ] Outreach Service publishes delivery results
- [ ] Campaign Service consumes delivery results
- [ ] Frontend: Outreach activity feed
- [ ] End-to-end campaign flow working locally

---

## Milestone 4 — Resilience and Observability

**Goal:** Make the system production-ready with circuit breakers and monitoring.

- [ ] Circuit breaker on inter-service HTTP calls
- [ ] Structured logging aggregation
- [ ] Health dashboard with live service polling
- [ ] Kubernetes manifests for all services
- [ ] CI pipeline

---

## Milestone 5 — Polish and Submission

**Goal:** Final review, documentation, and academic submission.

- [ ] Full documentation review
- [ ] Load and integration test suite
- [ ] Architecture diagram updated to reflect final state
- [ ] Demo preparation

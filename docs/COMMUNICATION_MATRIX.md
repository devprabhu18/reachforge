# Communication Matrix

## Legend

| Symbol | Meaning |
|---|---|
| ✓ | Implemented |
| M2 | Planned Milestone 2 |
| M3 | Planned Milestone 3 |

## Service-to-service communication

| From | To | Protocol | Direction | Status | Notes |
|---|---|---|---|---|---|
| Frontend | NGINX | REST (HTTP) | Sync request/response | ✓ | Via `/api/v1/*` |
| NGINX | Prospect Service | REST (HTTP) | Proxy | ✓ | Forwards `/api/v1/prospects/*` |
| NGINX | Campaign Service | REST (HTTP) | Proxy | ✓ | Forwards `/api/v1/campaigns/*` |
| NGINX | Template Service | REST (HTTP) | Proxy | ✓ | Forwards `/api/v1/templates/*` |
| NGINX | Outreach Service | REST (HTTP) | Proxy | ✓ | Forwards `/api/v1/outreach/*` |
| Campaign Service | Prospect Service | REST (HTTP) | Sync request | ✓ | Validate prospect IDs on launch; `PROSPECT_SERVICE_URL` env var |
| Campaign Service | Template Service | gRPC | Sync request | ✓ | Fetch and render template for campaign |
| Campaign Service | RabbitMQ | AMQP publish | Async | M3 | Publish `campaign.outreach_requested` |
| RabbitMQ | Outreach Service | AMQP consume | Async | M3 | Consume `campaign.outreach_requested` |
| Outreach Service | Mailpit | SMTP | Async | M3 | Send emails (dev only, no real delivery) |
| Outreach Service | RabbitMQ | AMQP publish | Async | M3 | Publish `outreach.delivered` / `outreach.failed` |
| RabbitMQ | Campaign Service | AMQP consume | Async | M3 | Consume delivery results |

## Health endpoints (all services, implemented ✓)

| Endpoint | Method | Returns |
|---|---|---|
| `/health` | GET | Liveness JSON |
| `/ready` | GET | Readiness JSON with DB check |

## Database isolation

Each service has its own PostgreSQL database. No cross-service DB connections are permitted.

| Service | Database | Port |
|---|---|---|
| Prospect Service | prospect_db | 5432 |
| Campaign Service | campaign_db | 5433 |
| Template Service | template_db | 5434 |
| Outreach Service | outreach_db | 5435 |

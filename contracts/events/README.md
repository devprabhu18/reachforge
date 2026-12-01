# Event Contracts

RabbitMQ message payload schemas for asynchronous inter-service communication.

## Planned events (Milestone 3+)

| Exchange | Routing Key | Producer | Consumer | Description |
|---|---|---|---|---|
| `reachforge.campaigns` | `campaign.outreach_requested` | Campaign Service | Outreach Service | Trigger outreach for a prospect |
| `reachforge.outreach` | `outreach.delivered` | Outreach Service | Campaign Service | Delivery confirmation |
| `reachforge.outreach` | `outreach.failed` | Outreach Service | Campaign Service | Delivery failure |

TypeScript interfaces for each event payload will be defined here and published
via the `@reachforge/shared-types` package so producers and consumers share the
same schema without coupling their codebases.

No event schemas are included in Milestone 1.

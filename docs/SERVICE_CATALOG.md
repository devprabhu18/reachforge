# Service Catalog

## Prospect Service

| Property | Value |
|---|---|
| Package | `@reachforge/prospect-service` |
| Port | 3001 |
| Database | `prospect_db` (PostgreSQL) |
| Owner | Developer 2 |
| Status | Milestone 1 skeleton ✓ |

Manages B2B prospect records: companies, contacts, firmographic data.

---

## Campaign Service

| Property | Value |
|---|---|
| Package | `@reachforge/campaign-service` |
| Port | 3002 |
| Database | `campaign_db` (PostgreSQL) |
| Owner | Developer 1 |
| Status | Milestone 1 skeleton ✓ |

Manages outreach campaigns: creation, scheduling, status transitions, coordination with Prospect and Template services.

---

## Template Service

| Property | Value |
|---|---|
| Package | `@reachforge/template-service` |
| Port | 3003 |
| Database | `template_db` (PostgreSQL) |
| Owner | Developer 3 |
| Status | Milestone 1 skeleton ✓ |

Manages reusable email templates with variable substitution.

---

## Outreach Service

| Property | Value |
|---|---|
| Package | `@reachforge/outreach-service` |
| Port | 3004 |
| Database | `outreach_db` (PostgreSQL) |
| Owner | Developer 3 |
| Status | Milestone 1 skeleton ✓ |

Handles outreach dispatch (via Mailpit locally) and delivery tracking. Consumes and produces RabbitMQ events.

---

## Shared Packages

| Package | Purpose |
|---|---|
| `@reachforge/logger` | Structured JSON logger + Express middleware |
| `@reachforge/shared-types` | TypeScript interfaces shared across all services |
| `@reachforge/shared-config` | Environment variable helpers |
| `@reachforge/web` | Next.js frontend application |

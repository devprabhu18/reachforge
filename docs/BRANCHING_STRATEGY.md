# Branching Strategy

## Main branches

| Branch | Purpose | Protection |
|---|---|---|
| `main` | Production-ready code | Requires PR, passing CI, one approval |
| `develop` | Integration branch | Requires PR from feature branches |

## Feature branches

Create feature branches off `develop`:

```
<type>/<service-or-scope>/<short-description>
```

### Types

| Type | When to use |
|---|---|
| `feat` | New feature or capability |
| `fix` | Bug fix |
| `chore` | Tooling, config, dependency updates |
| `docs` | Documentation only |
| `refactor` | Code change without behaviour change |
| `test` | Tests only |
| `infra` | Docker, Kubernetes, CI/CD changes |

### Examples

```
feat/prospect-service/crud-endpoints
feat/campaign-service/status-machine
fix/template-service/rendering-bug
docs/architecture/update-mermaid
infra/docker-compose/rabbitmq-setup
chore/deps/update-prisma-5.9
```

## Commit conventions

Follow Conventional Commits:

```
<type>(<scope>): <short description>

[optional body]

[optional footer]
```

**Examples:**
```
feat(prospect-service): add POST /api/v1/prospects endpoint
fix(campaign-service): handle null template ID in dispatch
chore(deps): update @prisma/client to 5.9.0
docs(architecture): add gRPC sequence diagram
```

## Pull request workflow

1. Create a feature branch off `develop`.
2. Keep PRs focused — one concern per PR.
3. Write a clear PR description including: what changed, why, and how to test.
4. Request review from the owner of any service you modified.
5. All CI checks must pass before merge.
6. Squash and merge into `develop`.
7. Delete the feature branch after merge.
8. Periodically merge `develop` into `main` for milestone releases.

## Shared contract changes

Changes to `contracts/proto/`, `contracts/events/`, `packages/shared-types/`, or `packages/shared-config/` affect all services and require review from all three developers before merge.

Label such PRs with `shared-contract`.

## Conflict resolution

- Rebase your feature branch on `develop` before opening a PR.
- Do not force-push to `develop` or `main`.
- Resolve merge conflicts locally and push the resolved branch.

# ReachForge — Kubernetes Deployment

Runs the full ReachForge stack on a local Minikube cluster. No Docker Hub or cloud account needed — images are built directly into Minikube's Docker daemon.

## Architecture

```
                    NodePort :30080
                        │
                   ┌────▼─────┐
                   │  NGINX   │  API gateway
                   └────┬─────┘
       ┌───────────────┼──────────────┬──────────────┐
       ▼               ▼              ▼               ▼
prospect-service  campaign-service  template-service  outreach-service
(port 3001)       (port 3002)       (port 3003 HTTP   (port 3004)
2 replicas                          port 50051 gRPC)
     │                 │   │              │                │
prospect-db       campaign-db  rabbitmq  template-db   outreach-db
(StatefulSet)    (StatefulSet)          (StatefulSet)  (StatefulSet)
                                                        mailpit (SMTP)
```

**What Kubernetes provides here:**
- Self-healing: `prospect-service` runs 2 replicas; a crashed pod is replaced automatically
- Liveness + readiness probes on every service
- Persistent storage via PVCs (database data survives pod restarts)
- ConfigMaps + Secrets for configuration

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Minikube | ≥ 1.32 | https://minikube.sigs.k8s.io/docs/start/ |
| kubectl | ≥ 1.28 | https://kubernetes.io/docs/tasks/tools/ |
| Docker Desktop | any | https://www.docker.com/products/docker-desktop/ |
| pnpm | ≥ 9 | `npm install -g pnpm@9` |

> **Important**: Docker Desktop must be **running** before you start Minikube.

---

## First-Time Setup (fresh machine)

### 1. Start Minikube

```bash
minikube start --cpus=4 --memory=4096
```

Verify it's up:

```bash
kubectl get nodes
# NAME       STATUS   ROLES           AGE
# minikube   Ready    control-plane   ...
```

### 2. Build images into Minikube

This builds all 4 service images directly into Minikube's Docker registry — no push to Docker Hub needed.

```bash
chmod +x k8s/scripts/*.sh
./k8s/scripts/build-local.sh
```

Each build takes ~2 minutes the first time (longer on slow connections). Subsequent builds are cached.

### 3. Deploy to Kubernetes

```bash
./k8s/scripts/deploy.sh
```

This applies manifests in order (namespace → secrets → config → databases → services) and waits for each tier before moving on.

### 4. Run database migrations

After the first deploy (or whenever a Prisma schema changes):

```bash
./k8s/scripts/migrate.sh
```

This port-forwards to each database temporarily, runs `prisma db push`, then cleans up.

### 5. Verify everything is running

```bash
kubectl get pods -n reachforge
```

Expected output — all 12 pods `1/1 Running`, no restarts:

```
NAME                                READY   STATUS    RESTARTS
campaign-db-0                       1/1     Running   0
campaign-service-xxx                1/1     Running   0
mailpit-xxx                         1/1     Running   0
nginx-xxx                           1/1     Running   0
outreach-db-0                       1/1     Running   0
outreach-service-xxx                1/1     Running   0
prospect-db-0                       1/1     Running   0
prospect-service-xxx (pod 1)        1/1     Running   0
prospect-service-xxx (pod 2)        1/1     Running   0
rabbitmq-0                          1/1     Running   0
template-db-0                       1/1     Running   0
template-service-xxx                1/1     Running   0
```

Direct health check on each service:

```bash
kubectl exec -n reachforge deployment/prospect-service -- wget -qO- http://localhost:3001/health
kubectl exec -n reachforge deployment/campaign-service -- wget -qO- http://localhost:3002/health
kubectl exec -n reachforge deployment/template-service -- wget -qO- http://localhost:3003/health
kubectl exec -n reachforge deployment/outreach-service -- wget -qO- http://localhost:3004/health
```

Each should return `{"status":"healthy","service":"..."}`.

---

## Accessing the Stack

### API Gateway (NGINX)

```bash
kubectl port-forward svc/nginx 8080:80 -n reachforge
```

Then hit the API:

```bash
# Prospect service
curl http://localhost:8080/api/v1/prospects/health

# Campaign service
curl http://localhost:8080/api/v1/campaigns/health

# Template service
curl http://localhost:8080/api/v1/templates/health

# Outreach service
curl http://localhost:8080/api/v1/outreach/health
```

### Mailpit (email UI — no real email sent)

```bash
kubectl port-forward svc/mailpit 8025:8025 -n reachforge
open http://localhost:8025
```

### RabbitMQ management UI

```bash
kubectl port-forward svc/rabbitmq 15672:15672 -n reachforge
open http://localhost:15672
# Login: reachforge / reachforge_pass
```

---

## Day-to-Day: Rebuilding After Code Changes

When you change service code:

```bash
# 1. Rebuild only the changed service
eval $(minikube docker-env)
docker build --platform linux/amd64 \
  -t reachforge-<service-name>:v0.1.0 \
  -f services/<service-name>/Dockerfile \
  .

# 2. Restart the deployment to pick up the new image
kubectl rollout restart deployment/<service-name> -n reachforge

# 3. Watch the rollout
kubectl rollout status deployment/<service-name> -n reachforge
```

Replace `<service-name>` with one of: `prospect-service`, `campaign-service`, `template-service`, `outreach-service`.

If you changed a **Prisma schema**, also run:

```bash
./k8s/scripts/migrate.sh
```

---

## Self-Healing Demo

`prospect-service` runs 2 replicas. Kubernetes replaces a crashed pod automatically.

**Step 1 — confirm both pods are up:**

```bash
kubectl get pods -n reachforge -l app=prospect-service
# NAME                               READY   STATUS
# prospect-service-xxx-aaa           1/1     Running
# prospect-service-xxx-bbb           1/1     Running
```

**Step 2 — keep sending requests in one terminal:**

```bash
kubectl port-forward svc/nginx 8080:80 -n reachforge &
while true; do
  curl -s http://localhost:8080/api/v1/prospects/health | python3 -c "import sys,json; print(json.load(sys.stdin).get('status'))"
  sleep 0.5
done
```

**Step 3 — delete one pod in another terminal:**

```bash
POD=$(kubectl get pod -n reachforge -l app=prospect-service -o jsonpath='{.items[0].metadata.name}')
kubectl delete pod "$POD" -n reachforge
```

**Step 4 — observe:**

```bash
kubectl get pods -n reachforge -l app=prospect-service -w
# prospect-service-xxx-aaa    1/1   Terminating
# prospect-service-xxx-ccc    0/1   Pending
# prospect-service-xxx-ccc    1/1   Running      ← replaced in ~10s
```

Requests in the first terminal continue returning `healthy` without interruption — the second pod was always serving traffic.

---

## Teardown

```bash
# Stop workloads but keep PVC data (databases survive)
./k8s/scripts/teardown.sh

# Stop everything and delete all data
./k8s/scripts/teardown.sh --delete-pvcs

# Stop Minikube entirely
minikube stop
```

---

## Troubleshooting

### A pod is in `CrashLoopBackOff`

```bash
# See crash logs
kubectl logs -n reachforge deployment/<service-name> --previous

# Describe the pod for events
kubectl describe pod -n reachforge -l app=<service-name>
```

Common causes:
- **Tables do not exist** → Run `./k8s/scripts/migrate.sh`
- **Image not found** → Rebuild with `build-local.sh` (images must be in Minikube's daemon)
- **Wrong kubectl context** → Run `kubectl config use-context minikube`

### Services can't reach each other

Check that your kubectl context is `minikube`, not an old cloud context:

```bash
kubectl config current-context
# minikube
```

If it shows something else:

```bash
kubectl config use-context minikube
```

### Images not found after `minikube stop / minikube start`

Images built into Minikube's daemon **survive** `minikube stop` as long as you don't run `minikube delete`. If you deleted the cluster, re-run `build-local.sh`.

---

## Manifest Reference

| File | Contents |
|------|----------|
| `00-namespace.yaml` | `reachforge` Namespace |
| `01-secrets.yaml` | DB credentials + RabbitMQ password (placeholder values, local dev only) |
| `02-configmap.yaml` | Non-sensitive config shared across services |
| `03-nginx-configmap.yaml` | NGINX `nginx.conf` mounted into the gateway pod |
| `infrastructure/prospect-db.yaml` | StatefulSet + headless Service (postgres:16-alpine, 1 Gi PVC) |
| `infrastructure/campaign-db.yaml` | StatefulSet + headless Service |
| `infrastructure/template-db.yaml` | StatefulSet + headless Service |
| `infrastructure/outreach-db.yaml` | StatefulSet + headless Service |
| `infrastructure/rabbitmq.yaml` | StatefulSet + headless Service (rabbitmq:3.13-management, 500 Mi PVC) |
| `infrastructure/mailpit.yaml` | Deployment + Service + PVC (axllent/mailpit:v1.20.3) |
| `services/prospect-service.yaml` | Deployment (2 replicas) + ClusterIP Service |
| `services/campaign-service.yaml` | Deployment + ClusterIP Service |
| `services/template-service.yaml` | Deployment + ClusterIP Service (HTTP 3003 + gRPC 50051) |
| `services/outreach-service.yaml` | Deployment + ClusterIP Service |
| `gateway/nginx.yaml` | Deployment + NodePort Service (`:30080`) |
| `scripts/build-local.sh` | Build all images into Minikube's Docker daemon |
| `scripts/deploy.sh` | Apply all manifests in dependency order |
| `scripts/migrate.sh` | Run Prisma db push for all services against K8s databases |
| `scripts/teardown.sh` | Remove all K8s resources |

---

## Security Notes

- Secrets in `01-secrets.yaml` use the same placeholder credentials as `docker-compose.yml` — fine for local dev / coursework demo only.
- For any real deployment, inject credentials via a secrets manager (Vault, Sealed Secrets, etc.) and never commit them.
- `.env` is gitignored. No real credentials are in this repo.
- `dist/` directories are gitignored. Never commit compiled output — it causes stale build artifacts in Docker images.

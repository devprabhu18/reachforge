#!/usr/bin/env bash
# =============================================================================
# deploy.sh — Apply all ReachForge Kubernetes manifests in dependency order
#
# Usage:
#   ./k8s/scripts/deploy.sh
#
# Prerequisites:
#   kubectl configured for your cluster (minikube start, etc.)
#   Images pushed to Docker Hub (run build-push.sh first)
#   YOUR_DOCKERHUB_USERNAME replaced in k8s/services/*.yaml
# =============================================================================
set -euo pipefail

K8S_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "Deploying ReachForge to Kubernetes..."
echo ""

echo "1/5  Namespace"
kubectl apply -f "${K8S_DIR}/00-namespace.yaml"

echo "2/5  Secrets"
kubectl apply -f "${K8S_DIR}/01-secrets.yaml"

echo "3/5  ConfigMaps"
kubectl apply -f "${K8S_DIR}/02-configmap.yaml"
kubectl apply -f "${K8S_DIR}/03-nginx-configmap.yaml"

echo "4/5  Infrastructure (databases, RabbitMQ, Mailpit)"
kubectl apply -f "${K8S_DIR}/infrastructure/"

echo "     Waiting for databases to be ready (up to 3 min)..."
kubectl rollout status statefulset/prospect-db  -n reachforge --timeout=180s
kubectl rollout status statefulset/campaign-db  -n reachforge --timeout=180s
kubectl rollout status statefulset/template-db  -n reachforge --timeout=180s
kubectl rollout status statefulset/outreach-db  -n reachforge --timeout=180s
kubectl rollout status statefulset/rabbitmq     -n reachforge --timeout=180s

echo "5/5  Application services + gateway"
kubectl apply -f "${K8S_DIR}/services/"
kubectl apply -f "${K8S_DIR}/gateway/"

echo ""
echo "Waiting for application services to be ready (up to 3 min)..."
kubectl rollout status deployment/prospect-service -n reachforge --timeout=180s
kubectl rollout status deployment/campaign-service -n reachforge --timeout=180s
kubectl rollout status deployment/template-service -n reachforge --timeout=180s
kubectl rollout status deployment/outreach-service -n reachforge --timeout=180s
kubectl rollout status deployment/nginx            -n reachforge --timeout=180s

echo ""
echo "ReachForge is running."
echo ""
echo "Get the gateway URL:"
echo "  minikube service nginx -n reachforge --url"
echo ""
echo "Or access directly:"
echo "  kubectl port-forward svc/nginx 8080:80 -n reachforge"
echo "  curl http://localhost:8080/health"

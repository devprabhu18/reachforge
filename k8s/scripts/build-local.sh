#!/usr/bin/env bash
# =============================================================================
# build-local.sh — Build all ReachForge images into Minikube's Docker daemon
# No Docker Hub / registry login needed.
#
# Usage:
#   ./k8s/scripts/build-local.sh
# =============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VERSION="${VERSION:-v0.1.0}"

echo "Pointing Docker at Minikube's daemon..."
eval "$(minikube docker-env)"

SERVICES=(
  "prospect-service"
  "campaign-service"
  "template-service"
  "outreach-service"
)

echo "Building ReachForge images @ ${VERSION}"
echo ""

for svc in "${SERVICES[@]}"; do
  IMAGE="reachforge-${svc}:${VERSION}"
  DOCKERFILE="services/${svc}/Dockerfile"

  echo "──────────────────────────────────────────"
  echo "  Building: ${IMAGE}"

  docker build \
    --platform linux/amd64 \
    -f "${REPO_ROOT}/${DOCKERFILE}" \
    -t "${IMAGE}" \
    "${REPO_ROOT}"

  echo "  Done: ${IMAGE}"
  echo ""
done

echo "All images built inside Minikube."
echo "Run ./k8s/scripts/deploy.sh to deploy."

#!/usr/bin/env bash
# Push all ReachForge service images to Docker Hub.
# Run this once after building images locally in Minikube.
#
# Usage: ./k8s/scripts/push-images.sh
#
# Prerequisites:
#   - docker login (run once: docker login -u devprabhu18)
#   - Images already built into Minikube's Docker daemon via build-local.sh

set -euo pipefail

REGISTRY="devprabhu18"
VERSION="v0.1.0"

SERVICES=(
  "prospect-service"
  "campaign-service"
  "template-service"
  "outreach-service"
)

echo "▶ Pointing Docker CLI at Minikube's daemon..."
eval "$(minikube docker-env)"

for svc in "${SERVICES[@]}"; do
  LOCAL="reachforge-${svc}:${VERSION}"
  REMOTE="${REGISTRY}/reachforge-${svc}:${VERSION}"

  echo ""
  echo "▶ Tagging  ${LOCAL} → ${REMOTE}"
  docker tag "${LOCAL}" "${REMOTE}"

  echo "▶ Pushing  ${REMOTE}"
  docker push "${REMOTE}"
done

echo ""
echo "✔ All images pushed to Docker Hub."
echo ""
echo "Next: apply updated manifests to the cluster"
echo "  kubectl apply -f k8s/services/ -n reachforge"

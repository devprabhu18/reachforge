#!/usr/bin/env bash
# =============================================================================
# build-push.sh — Build all ReachForge service images and push to Docker Hub
#
# Usage:
#   DOCKERHUB_USERNAME=yourname ./k8s/scripts/build-push.sh
#   # or export first:
#   export DOCKERHUB_USERNAME=yourname
#   ./k8s/scripts/build-push.sh
#
# Prerequisites:
#   docker login  (run once before this script)
# =============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VERSION="${VERSION:-v0.1.0}"

if [[ -z "${DOCKERHUB_USERNAME:-}" ]]; then
  echo "ERROR: DOCKERHUB_USERNAME is not set."
  echo "  Usage: DOCKERHUB_USERNAME=yourname ./k8s/scripts/build-push.sh"
  exit 1
fi

SERVICES=(
  "prospect-service"
  "campaign-service"
  "template-service"
  "outreach-service"
)

echo "Building and pushing ReachForge images as ${DOCKERHUB_USERNAME}/* @ ${VERSION}"
echo "Repo root: ${REPO_ROOT}"
echo ""

for svc in "${SERVICES[@]}"; do
  IMAGE="${DOCKERHUB_USERNAME}/reachforge-${svc}:${VERSION}"
  DOCKERFILE="services/${svc}/Dockerfile"

  echo "──────────────────────────────────────────"
  echo "  Building: ${IMAGE}"
  echo "  Context:  ${REPO_ROOT}"
  echo "  File:     ${DOCKERFILE}"
  echo ""

  docker build \
    --platform linux/amd64 \
    -f "${REPO_ROOT}/${DOCKERFILE}" \
    -t "${IMAGE}" \
    "${REPO_ROOT}"

  echo "  Pushing: ${IMAGE}"
  docker push "${IMAGE}"
  echo "  Done: ${IMAGE}"
  echo ""
done

echo "All images pushed."
echo ""
echo "Next: update k8s/services/*.yaml and replace YOUR_DOCKERHUB_USERNAME with ${DOCKERHUB_USERNAME}"
echo "  sed -i 's/YOUR_DOCKERHUB_USERNAME/${DOCKERHUB_USERNAME}/g' k8s/services/*.yaml"

#!/usr/bin/env bash
# =============================================================================
# teardown.sh — Delete all ReachForge Kubernetes resources
#
# Usage:
#   ./k8s/scripts/teardown.sh
#   ./k8s/scripts/teardown.sh --delete-pvcs   # also deletes persistent data
# =============================================================================
set -euo pipefail

K8S_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DELETE_PVCS=false

for arg in "$@"; do
  [[ "$arg" == "--delete-pvcs" ]] && DELETE_PVCS=true
done

echo "Tearing down ReachForge from Kubernetes..."
echo ""

echo "Removing application services and gateway..."
kubectl delete -f "${K8S_DIR}/services/"  --ignore-not-found
kubectl delete -f "${K8S_DIR}/gateway/"   --ignore-not-found

echo "Removing infrastructure..."
kubectl delete -f "${K8S_DIR}/infrastructure/" --ignore-not-found

echo "Removing ConfigMaps and Secrets..."
kubectl delete -f "${K8S_DIR}/03-nginx-configmap.yaml" --ignore-not-found
kubectl delete -f "${K8S_DIR}/02-configmap.yaml"       --ignore-not-found
kubectl delete -f "${K8S_DIR}/01-secrets.yaml"         --ignore-not-found

if $DELETE_PVCS; then
  echo "Deleting PersistentVolumeClaims (all data will be lost)..."
  kubectl delete pvc -n reachforge --all
  kubectl delete -f "${K8S_DIR}/00-namespace.yaml" --ignore-not-found
  echo "Namespace deleted."
else
  echo ""
  echo "PersistentVolumeClaims were kept. To delete all data as well, run:"
  echo "  ./k8s/scripts/teardown.sh --delete-pvcs"
fi

echo ""
echo "Teardown complete."

#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# dev-up.sh — Full local cluster bootstrap for the membership platform.
#
# What it does (idempotent — safe to re-run):
#   1. Validates prerequisites (kubectl, docker, colima)
#   2. Creates the 'membership' namespace
#   3. Builds Docker images for all four services
#      NOTE: Colima uses cri-dockerd, so Docker images are directly visible
#      to k3s — no separate image-loading step is needed.
#   4. Applies the Kustomize manifests (Kafka, Postgres, ConfigMaps, apps)
#   5. Waits for Kafka and Postgres to be ready
#   6. Rolls out app deployments so they pick up the freshly built images
#   7. Waits for all services to become Ready
#
# Usage:
#   bash scripts/dev-up.sh
#
# Prerequisites (run once before this script):
#   colima start --kubernetes
#   docker context use colima
# ---------------------------------------------------------------------------
set -euo pipefail

# Use the legacy builder (buildx not available in this Docker setup)
export DOCKER_BUILDKIT=0

NS=membership
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# ---- colours ---------------------------------------------------------------
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
info() { echo -e "${GREEN}==>${NC} $*"; }
warn() { echo -e "${YELLOW}WARN:${NC} $*"; }
die()  { echo -e "${RED}ERROR:${NC} $*" >&2; exit 1; }

# ---- 1. Prerequisites -------------------------------------------------------
info "Checking prerequisites..."
for cmd in kubectl docker colima; do
  command -v "$cmd" >/dev/null 2>&1 || die "'$cmd' not found in PATH."
done

docker info >/dev/null 2>&1 || {
  die "Docker daemon unreachable.\n  colima start --kubernetes && docker context use colima"
}

kubectl get nodes >/dev/null 2>&1 || {
  die "kubectl cannot reach the cluster.\n  colima kubernetes start"
}

info "Cluster node(s):"
kubectl get nodes

# ---- 2. Namespace -----------------------------------------------------------
info "Creating namespace '${NS}' (idempotent)..."
kubectl create namespace "${NS}" 2>/dev/null || true

# ---- 3. Build Docker images -------------------------------------------------
# cri-dockerd bridges Docker <-> k3s, so images built here are immediately
# available to the kubelet — no colima nerdctl / ctr import needed.
# Backend NestJS services (single-stage builds)
BACKEND_SERVICES=(
  platform-service
  member-service
  membership-service
  integration-mywellness
)

# All services for rollout restart / readiness waits
SERVICES=(
  platform-service
  member-service
  membership-service
  integration-mywellness
  admin-ui
)

for svc in "${BACKEND_SERVICES[@]}"; do
  img="membership/${svc}:latest"
  info "Building ${img}..."
  docker build -t "${img}" -f "apps/${svc}/Dockerfile" .
  info "Built ${img}"
done

# admin-ui — multi-stage Next.js build
info "Building membership/admin-ui:latest (Next.js multi-stage)..."
docker build -t "membership/admin-ui:latest" -f "apps/admin-ui/Dockerfile" .
info "Built membership/admin-ui:latest"

# ---- 4. Apply Kustomize manifests ------------------------------------------
info "Applying Kubernetes manifests (Kafka, Postgres, services)..."
kubectl apply -k "${ROOT}/deploy/kubernetes"

# ---- 5. Wait for infrastructure --------------------------------------------
info "Waiting for Postgres (up to 3 min)..."
kubectl -n "${NS}" rollout status deployment/postgres --timeout=180s

info "Waiting for Kafka (up to 5 min — first run pulls the image)..."
kubectl -n "${NS}" rollout status deployment/membership-kafka --timeout=300s

# ---- 6. Restart app deployments (pick up freshly built images) -------------
info "Rolling out app deployments..."
for svc in "${SERVICES[@]}"; do
  kubectl -n "${NS}" rollout restart deployment/"${svc}" 2>/dev/null || true
done

# ---- 7. Wait for all apps ---------------------------------------------------
info "Waiting for all services to become Ready (up to 3 min each)..."
for svc in "${SERVICES[@]}"; do
  kubectl -n "${NS}" rollout status deployment/"${svc}" --timeout=180s
done

# ---- Summary ----------------------------------------------------------------
echo ""
echo -e "${GREEN}All services are up!${NC}"
kubectl -n "${NS}" get pods -o wide
echo ""
echo "Access:"
echo "  Admin UI:     http://localhost  (via Ingress — admin-ui)"
echo "  (or)          kubectl -n ${NS} port-forward svc/admin-ui 3004:3004"
echo ""
echo "Useful commands:"
echo "  Logs:         kubectl -n ${NS} logs -f deployment/<service>"
echo "  Port-forward: kubectl -n ${NS} port-forward svc/platform-service 3000:3000"
echo "  All pods:     kubectl -n ${NS} get pods"

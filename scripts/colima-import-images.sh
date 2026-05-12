#!/usr/bin/env bash
# Build Docker images for all services.
#
# For Colima with Docker runtime (default):
#   cri-dockerd bridges Docker <-> k3s, so images built here are immediately
#   visible to the kubelet — NO separate image-loading step is needed.
#   Just run this script, then: pnpm k8s:apply
#
# For Colima with containerd runtime (--runtime containerd):
#   Images must be imported into the k8s.io containerd namespace.
#   Uncomment and use the import_image() block below.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! docker info >/dev/null 2>&1; then
  echo "ERROR: Cannot connect to the Docker daemon." >&2
  echo "  colima start --kubernetes && docker context use colima" >&2
  exit 1
fi

SERVICES=(
  platform-service
  member-service
  membership-service
  integration-mywellness
)

FAILED=0
for svc in "${SERVICES[@]}"; do
  img="membership/${svc}:latest"
  echo "==> Building ${img}"
  docker build -t "${img}" -f "apps/${svc}/Dockerfile" . || FAILED=$((FAILED + 1))
done

if [[ "${FAILED}" -gt 0 ]]; then
  echo "${FAILED} image(s) failed to build." >&2
  exit 1
fi

echo ""
echo "Done. Images are in Docker (visible to k3s via cri-dockerd)."
echo "Next: pnpm k8s:apply  (or: bash scripts/apply-local-k8s.sh)"

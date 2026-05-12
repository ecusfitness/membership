#!/usr/bin/env bash
# Apply deploy/kubernetes (namespace, Kafka, Postgres, apps) and wait for infra to be ready.
# Kafka is bundled as kafka.yaml (apache/kafka:3.8.0) — no Helm needed.
# Run after: bash scripts/colima-import-images.sh
set -euo pipefail
NS=membership
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
kubectl create namespace "${NS}" 2>/dev/null || true
kubectl apply -k "${ROOT}/deploy/kubernetes"
echo "Waiting for Postgres..."
kubectl -n "${NS}" rollout status deployment/postgres --timeout=180s
echo "Waiting for Kafka..."
kubectl -n "${NS}" rollout status deployment/membership-kafka --timeout=180s
echo "Infrastructure ready. Check app pods: kubectl -n ${NS} get pods"

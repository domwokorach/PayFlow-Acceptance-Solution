#!/usr/bin/env bash
# Isolated backend-only end-to-end run (GitHub Actions and local use). Everything is throwaway:
#   * its own Docker network, a PostgreSQL container on tmpfs, and the backend image built from backend/Dockerfile;
#   * freshly generated random API keys, never printed (masked in Actions);
#   * the SIMULATED provider only: Visa is disabled and no credentials are passed, so no outbound payment traffic is possible.
# Writes JUnit XML and the backend log to $E2E_OUT (default reports/e2e). Removes only the containers/network it created.
set -uo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"; here="$root/infrastructure/ci"
out="${E2E_OUT:-$root/reports/e2e}"; mkdir -p "$out"
run="payflow-e2e-$$"; net="$run-net"; port="${E2E_PORT:-18081}"
gen() { openssl rand -hex 24; }
key_a="$(gen)"; key_b="$(gen)"; key_ro="$(gen)"; dbpw="$(gen)"
for v in "$key_a" "$key_b" "$key_ro" "$dbpw"; do echo "::add-mask::$v"; done

cleanup() {
  docker logs "$run-api" > "$out/backend.log" 2>&1 || true
  docker rm -f "$run-api" "$run-db" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker network create "$net" >/dev/null || exit 1
docker run -d --name "$run-db" --network "$net" --tmpfs /var/lib/postgresql/data \
  -e POSTGRES_DB=payflow -e POSTGRES_USER=payflow -e POSTGRES_PASSWORD="$dbpw" \
  --health-cmd "pg_isready -U payflow -d payflow" --health-interval 2s --health-retries 30 postgres:17-alpine >/dev/null || exit 1
# Retry once: Docker Hub, Maven Central and the Alpine mirrors occasionally fail on shared CI runners. A real compile error fails both attempts.
build() { docker build -t payflow-api:e2e "$root/backend" > "$out/docker-build.log" 2>&1; }
build || { echo "backend image build failed once; retrying" >&2; sleep 10; build; } \
  || { echo "FAIL: backend image did not build" >&2; tail -40 "$out/docker-build.log" >&2; exit 1; }
for i in $(seq 1 60); do [ "$(docker inspect -f '{{.State.Health.Status}}' "$run-db")" = healthy ] && break; sleep 1; done

docker run -d --name "$run-api" --network "$net" -p "127.0.0.1:$port:8081" \
  -e PORT=8081 -e DB_URL=jdbc:postgresql://"$run-db":5432/payflow -e DB_USER=payflow -e DB_PASSWORD="$dbpw" \
  -e PAYFLOW_REQUIRE_STRONG_KEYS=true \
  -e PAYFLOW_DEMO_API_KEY="$key_a" \
  -e PAYFLOW_BOOTSTRAP_KEYS="e2e_merchant_b=$key_b" \
  -e PAYFLOW_READONLY_KEYS="demo_viewer=$key_ro" -e PAYFLOW_DEMO_VIEWER_SEED=true \
  -e PAYFLOW_VISA_ENABLED=false -e PAYFLOW_RECONCILER_ENABLED=true \
  -e PAYFLOW_OTLP_ENABLED=false -e PAYFLOW_OTLP_METRICS_ENABLED=false \
  payflow-api:e2e >/dev/null || exit 1

ok=0
for i in $(seq 1 60); do curl -fsS "http://127.0.0.1:$port/actuator/health" 2>/dev/null | grep -q '"UP"' && { ok=1; break; }; sleep 2; done
[ "$ok" = 1 ] || { echo "FAIL: backend never became healthy" >&2; docker logs "$run-api" 2>&1 | tail -40; exit 1; }
echo "backend healthy; running the payment lifecycle suite (simulator only, Visa disabled)"

E2E_API_BASE="http://127.0.0.1:$port/api/v1" E2E_API_KEY="$key_a" \
E2E_OTHER_MERCHANT_KEY="$key_b" E2E_OTHER_MERCHANT_ID=e2e_merchant_b \
E2E_READONLY_KEY="$key_ro" E2E_READONLY_MERCHANT_ID=demo_viewer E2E_REQUIRE_ALL=1 \
  python3 "$here/e2e_payment_flow.py" --junit "$out/junit.xml"

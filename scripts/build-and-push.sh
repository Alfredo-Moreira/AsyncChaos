#!/bin/bash
set -e

# Always run from the repo root, regardless of where this script is invoked from
# (VERSION, ./scripts/buildkitd.toml, and the build context are all root-relative).
cd "$(dirname "$0")/.."

REGISTRY="${REGISTRY:-192.168.4.99:5000}"
IMAGE_NAME="${IMAGE_NAME:-asyncchaos}"
VERSION=$(cat VERSION)
IMAGE="$REGISTRY/$IMAGE_NAME"
MIGRATE_IMAGE="$REGISTRY/${IMAGE_NAME}-migrate"

echo "── Lint ────────────────────────────────────────────────────────────────────"
pnpm lint

echo "── Format check ────────────────────────────────────────────────────────────"
pnpm exec prettier --check .

echo "── Unit tests ──────────────────────────────────────────────────────────────"
# Spin up an ephemeral test database (port 5433, tmpfs), migrate it, run the
# suite against it, and tear it down afterwards — even if tests fail (trap).
# The URL matches the creds in docker-compose.test.yml.
TEST_DB_URL="postgresql://asyncchaos:password@localhost:5433/asyncchaos_test"

cleanup_testdb() {
  docker compose -f docker-compose.test.yml down >/dev/null 2>&1 || true
}
trap cleanup_testdb EXIT

docker compose -f docker-compose.test.yml up -d

echo "Waiting for test database…"
for _ in $(seq 1 30); do
  if docker compose -f docker-compose.test.yml exec -T db-test \
      pg_isready -U asyncchaos -d asyncchaos_test >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

DATABASE_URL="$TEST_DB_URL" pnpm exec prisma migrate deploy
DATABASE_URL_TEST="$TEST_DB_URL" pnpm test

echo "── Build & push ($IMAGE:$VERSION, $MIGRATE_IMAGE:$VERSION) ────────────────"

# Create or reuse a buildx builder that allows insecure registry
if ! docker buildx inspect asyncchaos-builder &>/dev/null; then
  docker buildx create \
    --name asyncchaos-builder \
    --driver docker-container \
    --config ./scripts/buildkitd.toml \
    --use
else
  docker buildx use asyncchaos-builder
fi

docker buildx build \
  --platform linux/arm64 \
  --target runner \
  --tag "$IMAGE:$VERSION" \
  --tag "$IMAGE:latest" \
  --push \
  .

docker buildx build \
  --platform linux/arm64 \
  --target migrate \
  --tag "$MIGRATE_IMAGE:$VERSION" \
  --tag "$MIGRATE_IMAGE:latest" \
  --push \
  .

echo ""
echo "✓ Pushed $IMAGE:$VERSION"
echo "✓ Pushed $IMAGE:latest"
echo "✓ Pushed $MIGRATE_IMAGE:$VERSION"
echo "✓ Pushed $MIGRATE_IMAGE:latest"
echo ""
echo "To deploy on NAS:"
echo "  docker compose -f docker-compose.nas.yml pull"
echo "  docker compose -f docker-compose.nas.yml up -d"

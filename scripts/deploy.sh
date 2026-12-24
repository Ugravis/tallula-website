#!/usr/bin/env bash
# Builds the image here, ships it to the server over SSH and restarts the stack. See docs/deploy.md.
#
# Usage: DEPLOY_HOST=<ssh name> scripts/deploy.sh [--with-story] [version]
#   --with-story   first install only: also sends a database made from private/ (refused if one is there)
# Env: DEPLOY_HOST (required), DEPLOY_DIR (/opt/tallula), DEPLOY_PLATFORM (linux/amd64)
set -euo pipefail
cd "$(dirname "$0")/.."

WITH_STORY=
if [[ ${1:-} == --with-story ]]; then WITH_STORY=1; shift; fi
HOST=${DEPLOY_HOST:?set DEPLOY_HOST to the SSH name of the server}
DIR=${DEPLOY_DIR:-/opt/tallula}
PLATFORM=${DEPLOY_PLATFORM:-linux/amd64}
VERSION=${1:-$(git describe --tags --always --dirty)}
if [[ $VERSION == *-dirty ]]; then
  echo "Uncommitted changes: commit them or pass a version explicitly." >&2
  exit 1
fi
step() { printf '\n==> %s\n' "$*"; }

step "Build tallula:$VERSION ($PLATFORM)"
docker buildx build --platform "$PLATFORM" -t "tallula:$VERSION" --load .

step "Ship it to $HOST"
docker save "tallula:$VERSION" | gzip | ssh "$HOST" 'gunzip | docker load'
scp -qp docker-compose.prod.yml deploy/set-access.sh deploy/backup.sh "$HOST:$DIR/"

if [[ $WITH_STORY ]]; then
  step "Send the story"
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  DATABASE_PATH="$tmp/site.db" pnpm db:seed
  # One plain file, without the write-ahead log beside it
  DATABASE_PATH="$tmp/site.db" pnpm db:backup
  # Streamed into the volume: the text never lies on the server's disk outside of it
  cat "$tmp"/backups/*.db | ssh "$HOST" "cd '$DIR' && TALLULA_VERSION='$VERSION' docker compose -f docker-compose.prod.yml run --rm -T --no-deps web node -e '
    const fs = require(\"fs\");
    if (fs.existsSync(\"/data/site.db\")) { console.error(\"A database is already there: nothing sent.\"); process.exit(1); }
    fs.writeFileSync(\"/data/site.db\", fs.readFileSync(0), { mode: 0o600 });'"
fi

step "Restart on $HOST:$DIR"
remote=$(cat <<EOF
set -euo pipefail
cd "$DIR"
test -f .env || { echo "Missing $DIR/.env (template: deploy/.env.example)" >&2; exit 1; }
dc() { docker compose -f docker-compose.prod.yml "\$@"; }
# Copy of the database before migrations run (skipped on the first deploy)
if [ -n "\$(dc ps -q web 2>/dev/null)" ]; then dc exec -T web node scripts/backup.mjs </dev/null; fi
sed -i '/^TALLULA_VERSION=/d' .env && echo 'TALLULA_VERSION=$VERSION' >> .env
dc up -d --no-build --remove-orphans --wait --wait-timeout 90 || { dc logs --tail 50 web; exit 1; }
# Keep only the running version of our own image; never prune globally, other stacks share the daemon
docker image ls --format '{{.Repository}}:{{.Tag}}' | grep '^tallula:' | grep -v ':$VERSION\$' | xargs -r docker rmi || true
EOF
)
ssh "$HOST" "bash -c $(printf '%q' "$remote")" </dev/null
step "Deployed $VERSION"

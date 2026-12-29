#!/usr/bin/env bash
# Called by the host restic backup job before its snapshot.
# Writes a consistent SQLite dump into ./data/backups so restic picks it up.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p data/backups

container=$(docker ps -q \
  --filter label=com.docker.compose.project=gameday \
  --filter label=com.docker.compose.service=gameday | head -n1)
[[ -n $container ]] || { echo "gameday container is not running" >&2; exit 1; }

docker exec "$container" node --input-type=module -e '
import Database from "better-sqlite3";
const db = new Database("/var/lib/gameday/app.db");
await db.backup("/var/lib/gameday/backups/app.db");
db.close();
'

find data/backups -type f -mtime +7 -delete

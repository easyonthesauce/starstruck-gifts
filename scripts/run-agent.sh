#!/bin/bash
# Usage: run-agent.sh <agent-name>
# Called by the host crontab. Reads AGENT_SECRET from .env.local.

set -euo pipefail

AGENT="$1"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env.local"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: $ENV_FILE not found" >&2
  exit 1
fi

# Load only AGENT_SECRET from .env.local
AGENT_SECRET=$(grep -E '^AGENT_SECRET=' "$ENV_FILE" | cut -d= -f2- | tr -d '"'"'" | head -1)

if [[ -z "$AGENT_SECRET" ]]; then
  echo "ERROR: AGENT_SECRET not set in $ENV_FILE" >&2
  exit 1
fi

curl -sf -X POST \
  -H "X-Agent-Secret: $AGENT_SECRET" \
  "http://localhost:3000/api/agents/$AGENT" \
  | tee -a "/var/log/starstruck-$AGENT.log" \
  || echo "$(date): agent $AGENT failed" >> "/var/log/starstruck-$AGENT.log"

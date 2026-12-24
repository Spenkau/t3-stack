#!/bin/bash
set -e

TOKEN_HASH=$(cat /run/ws-token.sha256)

if [[ ! "$TOKEN_HASH" =~ ^[0-9a-f]{64}$ ]]; then
    echo "Invalid token hash" >&2
    exit 1
fi

exec codex exec-server \
    --listen ws://0.0.0.0:39001 \
    --ws-auth capability-token \
    --ws-token-sha256 "$TOKEN_HASH"

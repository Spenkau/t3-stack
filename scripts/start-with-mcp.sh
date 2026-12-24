#!/bin/bash
set -e

case "${1:-}" in
    t3)
        node /opt/mcp/mcp-forward.mjs \
            172.27.0.3 13773 127.0.0.1 3773 &
        ;;
    core)
        node /opt/mcp/mcp-forward.mjs \
            127.0.0.1 3773 t3-codex 13773 &
        ;;
    *)
        exit 1
        ;;
esac

MCP_PID=$!
shift

"$@" &
SERVICE_PID=$!

cleanup() {
    kill "$MCP_PID" "$SERVICE_PID" 2>/dev/null || true
    wait 2>/dev/null || true
}

trap cleanup EXIT
trap 'exit 0' TERM INT

wait -n "$MCP_PID" "$SERVICE_PID"
exit 1

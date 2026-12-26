#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock 2>/dev/null || true
  trap 'termux-wake-unlock 2>/dev/null || true' EXIT INT TERM
fi

node server.js "$@"

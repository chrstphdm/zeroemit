#!/usr/bin/env bash
# Checks that the dev container matches the versions pinned in the repository.
# Run it any time: bash .devcontainer/check.sh
set -uo pipefail

cd "$(dirname "$0")/.." || exit 1

failures=0
ok()   { printf '  ok    %s\n' "$1"; }
fail() { printf '  FAIL  %s\n' "$1"; failures=$((failures + 1)); }

# Never let a tool wait for input or hang: no stdin, 30 s limit.
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
run() {
  if command -v timeout > /dev/null 2>&1; then
    timeout 30 "$@" < /dev/null
  else
    "$@" < /dev/null
  fi
}

echo "Zero Emit environment check"

# Java: Nextflow needs 17 to 26.
if java_line="$(run java -version 2>&1 | head -n 1)"; then
  java_major="$(printf '%s' "$java_line" | sed -E 's/.*version "([0-9]+).*/\1/')"
  if [ "$java_major" -ge 17 ] && [ "$java_major" -le 26 ]; then
    ok "java ${java_major}"
  else
    fail "java ${java_major} (Nextflow needs 17 to 26)"
  fi
else
  fail "java not found"
fi

# Nextflow: must match .nextflow-version exactly.
want_nxf="$(tr -d '[:space:]' < .nextflow-version)"
if got_nxf="$(run nextflow -v 2>&1)" && printf '%s' "$got_nxf" | grep -qF "version ${want_nxf}"; then
  ok "nextflow ${want_nxf}"
else
  fail "nextflow: want ${want_nxf}, got '${got_nxf:-not found}'"
fi

# nf-test: just present.
if got_nft="$(run nf-test version 2>/dev/null | grep -Eo '[0-9]+\.[0-9]+\.[0-9]+' | head -n 1)" && [ -n "$got_nft" ]; then
  ok "nf-test ${got_nft}"
else
  fail "nf-test not found"
fi

# Node: major version must match .nvmrc.
want_node="$(tr -d '[:space:]' < .nvmrc)"
got_node="$(run node -v 2>/dev/null || true)"
if [ "${got_node#v}" != "${got_node}" ] && [ "$(printf '%s' "${got_node#v}" | cut -d. -f1)" = "$want_node" ]; then
  ok "node ${got_node}"
else
  fail "node: want ${want_node}.x, got '${got_node:-not found}'"
fi

# pnpm: must match packageManager.
want_pnpm="$(node -p 'require("./package.json").packageManager.split("@")[1]' 2>/dev/null)"
got_pnpm="$(run pnpm -v 2>&1 | tail -n 1 || true)"
if [ -n "$want_pnpm" ] && [ "$got_pnpm" = "$want_pnpm" ]; then
  ok "pnpm ${got_pnpm}"
else
  fail "pnpm: want ${want_pnpm:-?}, got '${got_pnpm:-not found}'"
fi

# Docker: the daemon (docker-in-docker) can take a few seconds to start.
docker_ok=0
for _ in $(seq 1 "${DOCKER_WAIT_TRIES:-15}"); do
  if run docker info > /dev/null 2>&1; then docker_ok=1; break; fi
  sleep 2
done
if [ "$docker_ok" -eq 1 ]; then
  ok "docker $(run docker version --format '{{.Server.Version}}' 2>/dev/null)"
else
  fail "docker daemon not reachable"
fi

if [ "$failures" -gt 0 ]; then
  echo "${failures} check(s) failed."
  exit 1
fi
echo "All checks passed."

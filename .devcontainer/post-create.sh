#!/usr/bin/env bash
# Installs the pinned toolchain inside the dev container.
# Versions come from the repository, never from "latest":
#   Nextflow -> .nextflow-version
#   pnpm     -> "packageManager" in package.json (through Corepack)
#   nf-test  -> NF_TEST_VERSION below
#   Node     -> .nvmrc (installed by the node feature, checked by check.sh)
set -euo pipefail

NF_TEST_VERSION="0.9.5"

cd "$(dirname "$0")/.."

# Corepack would otherwise stop and ask before downloading pnpm.
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0

NXF_VERSION="$(tr -d '[:space:]' < .nextflow-version)"
PNPM_VERSION="$(node -p 'require("./package.json").packageManager.split("@")[1]')"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "==> Nextflow ${NXF_VERSION}"
# The -dist asset is a self-contained launcher: no download at first run,
# and no drift from the pinned version.
curl -fsSL -o "$tmp/nextflow" \
  "https://github.com/nextflow-io/nextflow/releases/download/v${NXF_VERSION}/nextflow-${NXF_VERSION}-dist"
sudo install -m 0755 "$tmp/nextflow" /usr/local/bin/nextflow

echo "==> nf-test ${NF_TEST_VERSION}"
curl -fsSL "https://github.com/askimed/nf-test/releases/download/v${NF_TEST_VERSION}/nf-test-${NF_TEST_VERSION}.tar.gz" \
  | tar -xz -C "$tmp"
mkdir -p "$HOME/.nf-test"
mv -f "$tmp/nf-test.jar" "$HOME/.nf-test/nf-test.jar"
sudo install -m 0755 "$tmp/nf-test" /usr/local/bin/nf-test

echo "==> pnpm ${PNPM_VERSION} (Corepack)"
# Node 24 ships Corepack, and the node feature already puts its pnpm shim on
# the PATH: installing pnpm with npm on top of it would clash with the shim.
corepack enable
corepack install

echo "==> Workspace dependencies"
pnpm install --frozen-lockfile

bash .devcontainer/check.sh

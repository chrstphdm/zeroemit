#!/usr/bin/env bash
# Installs the pinned Nextflow and nf-test into /usr/local/bin.
# Used by post-create.sh (dev container) and by the CI.
#   Nextflow -> .nextflow-version
#   nf-test  -> NF_TEST_VERSION below
set -euo pipefail

NF_TEST_VERSION="0.9.5"

cd "$(dirname "$0")/.."
NXF_VERSION="$(tr -d '[:space:]' < .nextflow-version)"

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

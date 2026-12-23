#!/usr/bin/env bash
# Installs the pinned toolchain inside the dev container.
# Versions come from the repository, never from "latest":
#   Nextflow, nf-test -> install-nextflow.sh (.nextflow-version, NF_TEST_VERSION)
#   pnpm     -> "packageManager" in package.json (through Corepack)
#   Node     -> .nvmrc (installed by the node feature, checked by check.sh)
set -euo pipefail

cd "$(dirname "$0")/.."

# Corepack would otherwise stop and ask before downloading pnpm.
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0

PNPM_VERSION="$(node -p 'require("./package.json").packageManager.split("@")[1]')"

bash .devcontainer/install-nextflow.sh
ZEROEMIT_DEVCONTAINER=true bash .devcontainer/install-apptainer.sh

echo "==> pnpm ${PNPM_VERSION} (Corepack)"
# Node 24 ships Corepack, and the node feature already puts its pnpm shim on
# the PATH: installing pnpm with npm on top of it would clash with the shim.
corepack enable
corepack install

echo "==> Workspace dependencies"
pnpm install --frozen-lockfile

bash .devcontainer/check.sh

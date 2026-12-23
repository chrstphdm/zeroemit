#!/usr/bin/env bash
# Non-setuid package for the Linux exercises. See ADR 0034.
set -euo pipefail

version=1.6.1
arch=$(dpkg --print-architecture)
case "$arch" in
  amd64) digest=e1354c1906e464874c569f1403d9cca52d9e829abd10238344910a4b493e3586 ;;
  arm64) digest=5e75192a94f15b11049907c62d4729a0eb0bf09fb32ac91294590288f8f0aab1 ;;
  *) echo "Unsupported Apptainer package architecture: $arch" >&2; exit 1 ;;
esac
pkg="apptainer_${version}_${arch}.deb"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL --retry 3 "https://github.com/apptainer/apptainer/releases/download/v$version/$pkg" -o "$tmp/$pkg"
echo "$digest  $tmp/$pkg" | sha256sum --check
sudo apt-get update -q
sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends "$tmp/$pkg" uidmap fakeroot squashfs-tools
apptainer version

# Only provision mappings on disposable development and CI hosts.
if [[ "${GITHUB_ACTIONS:-}" == true || "${ZEROEMIT_DEVCONTAINER:-}" == true ]]; then
  if ! getsubids "$(id -un)" | grep -q .; then
    sudo apptainer config fakeroot --add "$(id -un)"
  fi
fi

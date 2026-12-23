#!/usr/bin/env bash
# Run from the repository root after atlas generation.
set -euo pipefail

# The pinned verifier only discovers act-01/02/03 directories. Alias later acts
# in a temporary view of the shipped course, keeping all YAML bytes intact.
course=$(mktemp -d .zeroemit/verify-hd.XXXXXX)
trap 'rm -rf -- "$course"' EXIT
ln -s "$PWD/packages" "$course/packages"
for act in levels/act-0[123458]-*; do
  target="$course/levels/act-03-${act##*/}"
  mkdir -p "$target"
  cp "$act"/*.yaml "$target/"
done

report=$(node .zeroemit/rc-art-source/packages/game/artwork/verify-rc-hd.mjs \
  .zeroemit/rc-hd .zeroemit/biomerenderer "$course" .zeroemit/disgusting-v2)
echo "$report"
# 37 levels + one object fixture, 3 styles, 4 LODs, 2 densities.
if [[ "$report" != *", 37 real browser levels, 912 plans, 456 exact density comparisons;"* ]]; then
  echo "Incomplete HD verification: expected all 37 browser levels and the object fixture." >&2
  exit 1
fi

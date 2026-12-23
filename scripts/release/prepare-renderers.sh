#!/usr/bin/env bash
# Run from the repository root with the pinned sources and compiled renderers.
set -euo pipefail

for stage in substrates disgusting-v2 disgusting-materials disgusting-faces disgusting-extra disgusting-corners; do
  node ".zeroemit/rc-art-source/packages/game/artwork/build-${stage}.mjs" .zeroemit/disgusting-v2
done
node .zeroemit/rc-terrain-source/packages/game/artwork/build-substrates-hd.mjs .zeroemit/terrain-pack-hd
node .zeroemit/rc-art-source/packages/game/artwork/build-rc-hd.mjs .zeroemit/disgusting-v2 .zeroemit/terrain-pack-hd .zeroemit/rc-hd
bash scripts/release/verify-hd.sh

# FlowGraph is compiled and type-checked by FlowRenderer with its own Svelte
# options. This ESM bridge keeps the host's strict optional properties intact.
mkdir -p packages/game/src/rc-generated
cat > packages/game/src/rc-generated/flow.mjs <<'EOF'
export { createReplay } from "../../../../.zeroemit/flowrenderer/dist/index.js";
export { default as Graph } from "../../../../.zeroemit/flowrenderer/visual/FlowGraph.svelte";
EOF
cat > packages/game/src/rc-generated/biome.ts <<'EOF'
import { BiomeRenderer, type VisualCatalog, type AssetPack } from "../../../../.zeroemit/biomerenderer/dist/index.js";
import * as pixi from "../../../../.zeroemit/biomerenderer/examples/consumer/node_modules/pixi.js";
import manifest from "./hd/manifest-2x.json";
const pages = import.meta.glob<string>("./hd/*.png", { eager: true, query: "?url", import: "default" });
const assetPack = { ...manifest, pages: manifest.pages.map(page => ({ ...page, src: pages["./hd/" + page.src.replace(/^\.\//, "")]! })) } as AssetPack;
export function create(container: HTMLElement, catalogue: VisualCatalog) {
  return BiomeRenderer.create({ container, pixi, catalog: catalogue, assetPack });
}
EOF
mkdir -p packages/game/src/rc-generated/hd
cp .zeroemit/rc-hd/*2x*.png .zeroemit/rc-hd/manifest-2x.json packages/game/src/rc-generated/hd/

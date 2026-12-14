// Checks the illustrated HD terrain pack (ADR 0025, #91) against a BiomeRenderer build ≥ 6.4
// (native frame density). Usage: node verify-substrates-hd.mjs [hd-dir] [x1-dir] [engine-dir]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
const require = createRequire(import.meta.url);
const hd = resolve(process.argv[2] ?? ".zeroemit/terrain-pack-hd"), x1 = resolve(process.argv[3] ?? ".zeroemit/terrain-pack"), engine = resolve(process.argv[4] ?? ".zeroemit/biomerenderer-hd");
const api = require(join(engine, "dist/index.js")), assets = require(join(engine, "dist/assets.js"));
const [major, minor] = api.API_VERSION.split(".").map(Number);
assert.ok(major > 6 || (major === 6 && minor >= 4), "needs BiomeRenderer ≥ 6.4, got " + api.API_VERSION);
const base = JSON.parse(readFileSync(join(x1, "manifest.json"), "utf8"));
const terrains = ["sand", "clay", "rock", "marsh", "urban"];
let plans = 0;
for (const density of [2, 4]) {
  const raw = JSON.parse(readFileSync(join(hd, `manifest-${density}x.json`), "utf8"));
  const png = readFileSync(join(hd, raw.pages[0].src.replace(/^\.\//, "")));
  assert.equal(png.readUInt32BE(16), raw.pages[0].width); assert.equal(png.readUInt32BE(20), raw.pages[0].height);
  // Same slots as the ×1 pack, plus the HD grid overlay: a drop-in replacement.
  assert.deepEqual(Object.keys(raw.frames).filter((k) => k !== "grid/overlay").sort(), Object.keys(base.frames).sort());
  const pack = api.defineAssetPack(raw), a = assets.createAssets(pack);
  for (const name of Object.keys(raw.frames)) {
    const f = api.inspectAssetFrame(name, pack);
    assert.equal(f.source, "external", name); assert.equal(f.density, density, name);
    const logical = [f.width, f.height, f.anchor.x, f.anchor.y].map((v) => v / density);
    if (name.startsWith("ground/")) assert.deepEqual(logical, [64, 47, 32, 16], name);
    else if (name.startsWith("decor/")) assert.deepEqual(logical, [64, 48, 32, 30], name);
    else if (name === "grid/overlay") assert.deepEqual(logical, [64, 32, 32, 16], name);
    else assert.deepEqual(logical, [1, 1, 0, 0], name);
  }
  // Real plans: every ground, transition, grid and decor draw resolves to this pack; decor stays under stains.
  const catalog = api.defineCatalog({ defaultBiome: "sand", biomes: Object.fromEntries(terrains.map((t) => [t, { label: t, sprite: "ze-" + t }])), layers: api.builtInCatalog.layers, objects: {} }, pack);
  const scene = require(join(engine, "dist/internal/scene.js"))(catalog, a);
  const cells = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) cells.push({ x, y, biome: terrains[(x + 2 * y) % 5], decoration: "compact", pollutants: (x + y) % 2 ? { pfas: 4, metaux: 9 } : {} });
  for (const pollutionStyle of ["zones", "stacks"]) {
    const plan = scene.compileScene({ width: 6, height: 4, biome: "sand", cells }, { pollutionStyle, grid: true, labels: false });
    let lastDecor = -1, firstSymbol = Infinity;
    plan.draws.forEach((d, i) => {
      if (!d.sprite) return;
      if (/^(ground|transition|decor)\//.test(d.sprite) || d.sprite === "grid/overlay") assert.equal(a.resolve(d.sprite).source, "external", d.sprite);
      if (d.sprite.startsWith("decor/")) lastDecor = i;
      if (/^(symbol|stack)\//.test(d.sprite)) firstSymbol = Math.min(firstSymbol, i);
    });
    assert.ok(lastDecor >= 0 && lastDecor < firstSymbol, "decor under stains");
    plans++;
  }
}
console.log(`HD terrain pack: ${Object.keys(base.frames).length + 1} slots at ×2 and ×4, all external with logical geometry intact; ${plans} real plans checked on BiomeRenderer ${api.API_VERSION}.`);

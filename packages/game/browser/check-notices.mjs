/** Run on the built host. Use --rc to require the combined HD candidate. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

const dist = new URL("../dist/", import.meta.url);
const notices = readFileSync(new URL("THIRD-PARTY-NOTICES.txt", dist), "utf8");
const sw = readFileSync(new URL("sw.js", dist), "utf8");
assert.ok(sw.includes("THIRD-PARTY-NOTICES.txt"), "Notices missing from offline cache");
for (const file of ["NOTICE", "LICENSE", "LICENSE-CONTENT", "CREDITS.md"]) {
  assert.ok(notices.includes(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8").trim()), file);
}
const packages = [...notices.matchAll(/^=== (.+)@[^@]+? \(.+\) ===$/gm)].map((match) => match[1]);
for (const name of ["antlr4ng", "svelte", "@fontsource-variable/jost", "@fontsource/jetbrains-mono", "@fontsource/silkscreen"]) {
  assert.ok(packages.includes(name), name);
}

const rc = process.argv.includes("--rc");
const build = JSON.parse(readFileSync(new URL("build-info.json", dist), "utf8"));
assert.ok(!build.rehearsal && !sw.includes("WeeklyPodium-"), "Local leaderboard rehearsal cannot be distributed");
assert.deepEqual(build.features, { flow: rc, biome: rc, hd: rc }, "Unexpected renderer configuration");
const assets = new URL("assets/", dist);
const pages = readdirSync(assets).filter((file) => /^rc-(art|terrain)-2x-.*\.png$/.test(file));
assert.equal(pages.length, rc ? 6 : 0);
if (rc) {
  for (const name of ["flowrenderer", "biomerenderer", "pixi.js", "elkjs", "@xyflow/svelte", "@xyflow/system"]) {
    assert.ok(packages.includes(name), name);
  }
  const pins = JSON.parse(readFileSync(new URL("../../../release/components.json", import.meta.url), "utf8"));
  for (const key of ["biomerenderer", "flowrenderer", "graphicsPack", "terrainPack"]) assert.ok(notices.includes(pins[key]), key);
  for (const page of pages) {
    const hash = createHash("sha256").update(readFileSync(new URL(page, assets))).digest("hex");
    assert.ok(notices.includes(`SHA-256 ${hash}`), page);
  }
} else {
  for (const name of ["flowrenderer", "biomerenderer", "pixi.js", "elkjs"]) assert.ok(!packages.includes(name), name);
}
console.log(`Verified notices for ${packages.length} bundled components.`);

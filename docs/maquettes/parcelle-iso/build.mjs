// Builds the isometric plot mock-up (docs/13-parcelle-isometrique.md) into .zeroemit/maquette-parcelle/.
// It consumes, without copying them into the repository: the pinned public BiomeRenderer build,
// the generated Zero Emit terrain pack (PR #63) and the plot adapter (PR #61). Nothing here ships.
// Usage, from the repository root, after `pnpm install` and `pnpm --filter @zeroemit/levels build`:
//   node docs/maquettes/parcelle-iso/build.mjs
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ENGINE_SHA = "d94c0b77b7731cef158352fc4e6e7ee5e1ee709e"; // BiomeRenderer 6.2.0-alpha.0, same pin as ADR 0024
const here = import.meta.dirname;
const root = resolve(here, "../../..");
const game = join(root, "packages/game");
const engine = resolve(process.env.ZEROEMIT_BIOME_RENDERER_DIR ?? join(root, ".zeroemit/biomerenderer"));
const out = join(root, ".zeroemit/maquette-parcelle");
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: "inherit" });

if (!existsSync(join(engine, "dist/index.js"))) {
  if (!existsSync(engine)) run("git", ["clone", "--quiet", "https://github.com/chrstphdm/biomerenderer", engine]);
  run("git", ["checkout", "--quiet", ENGINE_SHA], engine);
  run("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund"], engine);
  run("npm", ["run", "build"], engine);
}
const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: engine, encoding: "utf8" }).trim();
if (head !== ENGINE_SHA) console.warn(`warning: BiomeRenderer at ${head}, the mock-up is pinned to ${ENGINE_SHA}`);

run("node", ["packages/game/artwork/build-substrates.mjs"]);

// Real levels, as the game loads them: the mock-up never invents a map.
const fromGame = createRequire(join(game, "package.json"));
const { loadPack } = await import(pathToFileURL(fromGame.resolve("@zeroemit/levels/node")).href);
const pack = await loadPack(join(root, "levels"));
const levels = pack.levels.map(({ level }) => ({ id: level.id, act: level.act, order: level.order, title: level.title, goal: level.goal, starter: level.starter, map: level.map }));
mkdirSync(join(here, ".generated"), { recursive: true });
writeFileSync(join(here, ".generated/levels.json"), JSON.stringify(levels));

const pkgDir = (name) => realpathSync(join(game, "node_modules", name));
const { build } = await import(pathToFileURL(fromGame.resolve("vite")).href);
await build({
  root: here,
  base: "./",
  logLevel: "warn",
  resolve: {
    alias: {
      biomerenderer: join(engine, "dist/index.js"),
      "pixi.js": realpathSync(join(engine, "node_modules/pixi.js")),
      "@zeroemit/levels": pkgDir("@zeroemit/levels"),
      "@fontsource-variable/jost": pkgDir("@fontsource-variable/jost"),
      "@fontsource/jetbrains-mono": pkgDir("@fontsource/jetbrains-mono"),
      "@fontsource/silkscreen": pkgDir("@fontsource/silkscreen"),
    },
  },
  build: { outDir: out, emptyOutDir: true, commonjsOptions: { include: [/biomerenderer/, /node_modules/] } },
});
mkdirSync(join(out, "terrain"), { recursive: true });
cpSync(join(root, ".zeroemit/terrain-pack/substrates.png"), join(out, "terrain/substrates.png"));
cpSync(join(root, ".zeroemit/terrain-pack/manifest.json"), join(out, "terrain/manifest.json"));
console.log(`Mock-up built in ${out} (BiomeRenderer ${head.slice(0, 7)}). Serve that folder over HTTP and open index.html.`);

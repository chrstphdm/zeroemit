import { svelte } from "@sveltejs/vite-plugin-svelte";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { bundleNotices } from "./vite-notices.js";
import { offline } from "./vite-offline.js";

import { execFileSync } from "node:child_process";

// One version for the whole application: the root package.json, kept by Release Please (docs/RELEASING.md).
const { version } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };
// The commit the build comes from, for bug reports: CI provides it, otherwise git; "dev" outside a checkout.
function commitOf(): string {
  const fromEnv = process.env["ZEROEMIT_COMMIT"] ?? process.env["GITHUB_SHA"];
  if (fromEnv) return fromEnv;
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "dev";
  }
}
const commit = commitOf();
let rehearsal = false;
let beta = false;
const features = { flow: false, biome: false, hd: false };

// Static site: relative base so it works on GitHub Pages under any path.
export default defineConfig({
  base: "./",
  define: { __GAME_VERSION__: JSON.stringify(version), __GAME_COMMIT__: JSON.stringify(commit) },
  plugins: [
    // FlowRenderer lives outside packages/game. Keep scoped CSS independent of the checkout path.
    svelte({ compilerOptions: { rootDir: fileURLToPath(new URL("../../", import.meta.url)) } }),
    bundleNotices(),
    {
      name: "zeroemit-build-info",
      apply: "build",
      configResolved({ env, mode }) {
        rehearsal = mode === "rehearsal";
        beta = env["VITE_PUBLIC_BETA"] === "1";
        features.flow = env["VITE_RC_FLOW"] === "1";
        features.biome = env["VITE_RC_BIOME"] === "1";
        features.hd = env["VITE_RC_HD"] === "1";
      },
      // A prepared checkout can still build the standard game. Avoid importing
      // any generated PNGs before tree shaking eliminates the unused adapter.
      load(id) {
        if (!features.biome && id.endsWith("/rc-generated/biome.ts")) return "export {}";
        if (!features.flow && id.endsWith("/rc-generated/flow.mjs")) return "export {}";
      },
      generateBundle() {
        const source = JSON.stringify({ version, commit, features, ...(beta ? { beta } : {}), ...(rehearsal ? { rehearsal } : {}) }) + "\n";
        this.emitFile({ type: "asset", fileName: "build-info.json", source });
      },
    },
    offline(),
  ],
  worker: { format: "es" },
  server: { fs: { allow: ["../.."] } },
  build: { target: "es2023" },
});

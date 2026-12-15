import { svelte } from "@sveltejs/vite-plugin-svelte";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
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

// Static site: relative base so it works on GitHub Pages under any path.
export default defineConfig({
  base: "./",
  define: { __GAME_VERSION__: JSON.stringify(version), __GAME_COMMIT__: JSON.stringify(commit) },
  plugins: [
    svelte(),
    offline(),
    // build-info.json: the version and commit of this build, checked by scripts/release/build-artifacts.mjs.
    { name: "zeroemit-build-info", apply: "build", generateBundle() { this.emitFile({ type: "asset", fileName: "build-info.json", source: JSON.stringify({ version, commit }) + "\n" }); } },
  ],
  worker: { format: "es" },
  server: { fs: { allow: ["../.."] } },
  build: { target: "es2023" },
});

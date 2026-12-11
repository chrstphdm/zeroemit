import { svelte } from "@sveltejs/vite-plugin-svelte";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { offline } from "./vite-offline.js";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

// Static site: relative base so it works on GitHub Pages under any path.
export default defineConfig({
  base: "./",
  define: { __GAME_VERSION__: JSON.stringify(version) },
  plugins: [svelte(), offline()],
  worker: { format: "es" },
  server: { fs: { allow: ["../.."] } },
  build: { target: "es2023" },
});

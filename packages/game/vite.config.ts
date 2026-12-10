import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

// Static site: relative base so it works on GitHub Pages under any path.
export default defineConfig({
  base: "./",
  plugins: [svelte()],
  worker: { format: "es" },
  server: { fs: { allow: ["../.."] } },
  build: { target: "es2023" },
});

/**
 * Offline play (docs/08-stack-licences.md, "hors ligne (PWA)"): builds
 * src/sw/sw.ts as `sw.js` next to index.html, and fills in the files it
 * keeps (this build's own files, without the .woff fallbacks that browsers
 * with service workers never load) and a cache name derived from them.
 */
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const ENTRY = fileURLToPath(new URL("./src/sw/sw.ts", import.meta.url));
/** Served from public/, outside the bundle. */
const PUBLIC = ["favicon.svg", "manifest.webmanifest"];

export function offline(): Plugin {
  return {
    name: "zeroemit-offline",
    // Include Vite's generated HTML and CSS in the first offline install.
    enforce: "post",
    apply: "build",
    config: () => ({
      build: {
        rolldownOptions: {
          input: { index: fileURLToPath(new URL("./index.html", import.meta.url)), sw: ENTRY },
          output: { entryFileNames: (chunk: { name: string }) => (chunk.name === "sw" ? "sw.js" : "assets/[name]-[hash].js") },
        },
      },
    }),
    generateBundle(_options, bundle) {
      const sw = bundle["sw.js"];
      if (sw === undefined || sw.type !== "chunk") throw new Error("zeroemit-offline: sw.js was not built");
      const files = [...Object.keys(bundle).filter((f) => f !== "sw.js" && !f.endsWith(".woff")), ...PUBLIC].sort();
      const hash = createHash("sha256");
      for (const f of files) {
        const out = bundle[f];
        hash.update(f);
        if (out !== undefined) hash.update(out.type === "chunk" ? out.code : out.source);
      }
      const cache = `zeroemit-${hash.digest("hex").slice(0, 12)}`;
      if (!sw.code.includes("__PRECACHE__") || !sw.code.includes("__CACHE__")) throw new Error("zeroemit-offline: placeholders missing from sw.js");
      sw.code = sw.code.replaceAll("__PRECACHE__", JSON.stringify(files)).replaceAll("__CACHE__", JSON.stringify(cache));
    },
  };
}

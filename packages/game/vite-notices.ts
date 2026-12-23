/** Build-time only. Inspect the emitted chunks of both Vite builds, including lazy imports. */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (file: string) => {
  const text = readFileSync(file, "utf8").trim();
  if (!text) throw new Error(`Empty notice: ${file}`);
  return text;
};

function packageNotice(dir: string): [string, string] {
  const { name, version, license } = JSON.parse(read(join(dir, "package.json")));
  // Exclude internal review notes such as LICENSE_REVIEW.md from the distributed documents.
  const files = readdirSync(dir).filter((file) => /^(licen[cs]e|copying|notice|copyright)(\.(txt|md|rst))?$/i.test(file)).sort();
  const complete = files.some((file) => /^(licen[cs]e|copying)/i.test(file));
  const engine = name === "biomerenderer" || name === "flowrenderer";
  if (!name || !version || !license || !complete || (engine && !files.includes("NOTICE"))) {
    throw new Error(`Missing package licence: ${dir}`);
  }
  const texts = files.map((file) => read(join(dir, file)));
  if (name === "elkjs") {
    const source = readFileSync(join(dir, "lib/elk.bundled.js"));
    if (version !== "0.12.0" || createHash("sha256").update(source).digest("hex") !== "1222e44f953ce7746af23801e723708f8e6f436b8b377a6a5fc7552f34a307b3") {
      throw new Error("Review ELK source links for this build of elkjs");
    }
    texts.unshift(
      "Copyright (c) 2017, 2021 Kiel University and others. EPL-2.0 selected.",
      "Source code under EPL-2.0 is available at the following links (Code > Download ZIP):",
      "https://github.com/kieler/elkjs/tree/ff5771d7165445c42c408bb8a090c8035272218c",
      "https://github.com/eclipse-elk/elk/tree/323312916048544e4e594eab3303cdb0d01e2929",
    );
  }
  return [`${name}@${version} (${license})`, texts.join("\n\n")];
}

function notices(ids: Set<string>): string {
  const sections = [read(join(root, "NOTICE")), read(join(root, "LICENSE")), read(join(root, "LICENSE-CONTENT")), read(join(root, "CREDITS.md"))];
  const dirs = new Set<string>();
  const pages = new Set<string>();
  const engines = new Set<string>();
  for (const id of ids) {
    if (id.startsWith("\0")) continue;
    const module = id.split("?")[0]!.replaceAll("\\", "/");
    // Match the innermost installation (npm and pnpm, including scoped packages).
    const npm = module.match(/^.*\/node_modules\/(?:@[^/]+\/)?[^/]+/);
    const engine = module.match(/\/\.zeroemit\/(biomerenderer|flowrenderer)\//);
    if (npm) dirs.add(npm[0]);
    else if (engine) engines.add(engine[1]!);
    else if (module.includes("/rc-generated/hd/") && module.endsWith(".png")) pages.add(module);
  }

  if (engines.size || pages.size) {
    const pins = JSON.parse(read(join(root, "release/components.json")));
    const pin = (key: string) => {
      if (!/^[a-f0-9]{40}$/.test(pins[key])) throw new Error(`Missing component pin: ${key}`);
      return pins[key];
    };
    for (const name of [...engines].sort()) {
      sections.push(`https://github.com/chrstphdm/${name}/tree/${pin(name)}`);
      dirs.add(join(root, ".zeroemit", name));
    }
    if (pages.size) {
      sections.push(
        "Zero Emit HD artwork (2x), by the Zero Emit contributors",
        `Art and repacking: https://github.com/chrstphdm/zeroemit/tree/${pin("graphicsPack")}/packages/game/artwork`,
        `Terrain: https://github.com/chrstphdm/zeroemit/tree/${pin("terrainPack")}/packages/game/artwork`,
        ...[...pages].sort().map((page) => `${basename(page)} SHA-256 ${createHash("sha256").update(readFileSync(page)).digest("hex")}`),
      );
    }
  }

  const packages = new Map<string, string>();
  for (const dir of dirs) {
    const [key, text] = packageNotice(dir);
    if (packages.has(key) && packages.get(key) !== text) throw new Error(`Conflicting notices for ${key}`);
    packages.set(key, text);
  }
  const required = ["antlr4ng", "@fontsource-variable/jost", "@fontsource/jetbrains-mono", "@fontsource/silkscreen"];
  if (engines.has("flowrenderer")) required.push("@xyflow/svelte", "@xyflow/system", "elkjs");
  if (engines.has("biomerenderer")) required.push("pixi.js");
  const keys = [...packages.keys()].sort();
  for (const name of required) {
    if (!keys.some((key) => key.startsWith(name + "@"))) throw new Error(`Missing bundle evidence: ${name}`);
  }
  for (const key of keys) sections.push(`=== ${key} ===\n\n${packages.get(key)}`);
  return sections.join("\n\n") + "\n";
}

export function bundleNotices(): Plugin {
  const ids = new Set<string>();
  // The simulator worker is built separately and reaches the host as a single JS asset.
  const collect = (bundle: Record<string, { moduleIds?: readonly string[]; type: string }>) => {
    for (const file of Object.values(bundle)) {
      for (const id of file.moduleIds ?? []) ids.add(id);
    }
  };
  return {
    name: "zeroemit-notices",
    apply: "build",
    buildStart() {
      ids.clear();
    },
    config: () => ({
      worker: { plugins: () => [{ name: "zeroemit-worker-notices", generateBundle: (_, bundle) => collect(bundle) }] },
    }),
    generateBundle(_, bundle) {
      collect(bundle);
      this.emitFile({ type: "asset", fileName: "THIRD-PARTY-NOTICES.txt", source: notices(ids) });
    },
  };
}

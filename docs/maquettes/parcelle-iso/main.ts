/*
 * Mock-up of the isometric plot (docs/13-parcelle-isometrique.md). Public BiomeRenderer API only,
 * the Zero Emit adapter (PR #61) and terrain pack (PR #63) as they are. The host draws the
 * threshold and certification markers, the labels and the accessible twin in HTML.
 */
import "@fontsource-variable/jost";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/silkscreen/latin-400.css";
import "../../../packages/game/src/app.css";
import "./mock.css";
import * as PIXI from "pixi.js";
import { BiomeRenderer, defineAssetPack, defineCatalog, inspectScene, type AssetPack, type RenderOptions, type VisualCatalog } from "biomerenderer";
import { POLLUTANTS, type Pollutant, type Tile } from "@zeroemit/levels";
import { diffPlot, PLOT_OPTIONS, projectPlot, type PlotProjection } from "../../../packages/game/src/lib/biome-adapter";
import { substrateCatalog } from "../../../packages/game/src/lib/biome-substrates";
import { POLLUTANT_NAMES, TERRAIN_NAMES } from "../../../packages/game/src/lib/i18n";
import LEVELS from "./.generated/levels.json";

type Level = { id: string; act: number; order: number; title: { fr: string }; goal: { fr: string }; starter: string; map: { threshold: number; tiles: Tile[] } };
const levels = LEVELS as unknown as Level[];
const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const lang = "fr" as const;
/** The adapter's options (labels false, surfaceTint off) are the recommended ones. */
// ?tint=blend&opacity=0.35 compares the engine's surface tint (intensity) with terrain readability.
const query = new URLSearchParams(location.search);
const OPTIONS: RenderOptions = {
  ...PLOT_OPTIONS,
  ...(query.has("tint") ? { surfaceTint: query.get("tint") as RenderOptions["surfaceTint"] } : {}),
  ...(query.has("opacity") ? { tintOpacity: Number(query.get("opacity")) } : {}),
};
/** Flux and fiche colours, read from the game's own tokens (app.css) so this table cannot drift. */
const token = (p: Pollutant): string => getComputedStyle(document.documentElement).getPropertyValue(`--p-${p}`).trim().toLowerCase() || "?";

const total = (t: Tile): number => POLLUTANTS.reduce((a, p) => a + (t.pollutants[p] ?? 0), 0);
const over = (t: Tile, threshold: number): boolean => total(t) > threshold;
const values = (t: Tile): string =>
  POLLUTANTS.filter((p) => (t.pollutants[p] ?? 0) > 0).map((p) => `${POLLUTANT_NAMES[p][lang].toLowerCase()} ${t.pollutants[p]}`).join(", ") || "aucun polluant";
const warn = `<svg class="warn" viewBox="0 0 12 12" aria-hidden="true"><path d="M5 1h2v2h1v2h1v2h1v2h1v2H1V9h1V7h1V5h1V3h1z"/><path class="bang" d="M5.5 4.5h1v3h-1zM5.5 8.5h1v1h-1z"/></svg>`;

let pack: AssetPack;
let catalog: VisualCatalog;
let level = levels.find((l) => l.id === "one-then-fifty") ?? levels[0]!;
let shown: Tile[] = [];
let lit = new Set<string>();
let plot: PlotProjection | null = null;
let small: BiomeRenderer | null = null;
let big: BiomeRenderer | null = null;
let failPixi = false;
let decor = query.get("decor") !== "off";

/** World centre of a cell's top face, from the public scene origin (64x32 isometric grid). */
function centre(p: PlotProjection, x: number, y: number): { x: number; y: number } {
  const o = inspectScene(p.scene, OPTIONS, catalog, pack).origin;
  return { x: o.x + (x - y) * 32, y: o.y + (x + y) * 16 };
}

/** Whole-pixel scale: pixel art never sits between two screen pixels. */
function frame(r: BiomeRenderer, p: PlotProjection, max = Infinity): void {
  const cam = r.getCamera();
  const span = p.scene.width + p.scene.height;
  // Plateau plus its earth slice and a margin for the coordinates around it.
  const fit = Math.min((cam.width - 20) / (span * 32), (cam.height - 36) / (span * 16 + 15));
  const scale = Math.max(1, Math.min(max, Math.floor(fit)));
  const pts = p.scene.cells.map((c) => centre(p, c.x, c.y));
  const xs = pts.map((q) => q.x);
  const ys = pts.map((q) => q.y);
  r.setCamera({ scale });
  r.centerOn((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2 + 8);
}

function tileLabel(t: Tile): string {
  const state = over(t, level.map.threshold) ? `au-dessus du seuil de ${level.map.threshold}` : "sous le seuil";
  return `${t.tile}, ${TERRAIN_NAMES[t.terrain][lang].toLowerCase()} : ${values(t)}. Total ${total(t)}, ${state}.`;
}

/** The accessible twin: one button per tile, over its block; tags and markers are host presentation. */
function overlay(host: HTMLElement, r: BiomeRenderer, p: PlotProjection, compact: boolean): void {
  host.replaceChildren();
  const scale = r.getCamera().scale;
  const zones = p.zones;
  const tags = document.createElement("div");
  tags.className = "tags";
  tags.setAttribute("aria-hidden", "true");
  for (const zone of zones) {
    const row = document.createElement("div");
    row.setAttribute("role", "row");
    row.className = "row";
    for (const t of p.tiles.filter((x) => x.zone === zone)) {
      const cell = p.scene.cells.find((c) => c.label === t.tile)!;
      const w = centre(p, cell.x, cell.y);
      const s = r.worldToScreen(w.x, w.y);
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "gridcell");
      b.className = "tile";
      b.dataset.tile = t.tile;
      b.style.left = `${s.x}px`;
      b.style.top = `${s.y}px`;
      b.style.setProperty("--w", `${64 * scale}px`);
      b.style.setProperty("--h", `${32 * scale}px`);
      b.setAttribute("aria-label", tileLabel(t));
      b.classList.toggle("lit", lit.has(t.tile));
      const hot = over(t, level.map.threshold);
      b.innerHTML = `<svg class="diamond" viewBox="0 0 64 32" preserveAspectRatio="none" aria-hidden="true"><path d="M32 1L63 16L32 31L1 16Z"/></svg>`;
      const top = r.worldToScreen(w.x, w.y - 16);
      if (hot) {
        // Threshold marker: host presentation, a shape and not only a colour.
        const mark = document.createElement("span");
        mark.className = "hotmark";
        // Inside its own face, by the left corner: a shared vertex would be ambiguous.
        const inner = r.worldToScreen(w.x - 20, w.y);
        mark.style.left = `${inner.x}px`;
        mark.style.top = `${inner.y}px`;
        mark.innerHTML = warn;
        tags.append(mark);
      }
      if (lit.has(t.tile)) {
        const tag = document.createElement("span");
        tag.className = `tag${hot ? " hot" : ""}`;
        tag.style.left = `${top.x}px`;
        tag.style.top = `${top.y - 10}px`;
        tag.innerHTML = `<b>${t.tile}</b><i>${total(t)}</i>`;
        tags.append(tag);
      }
      if (compact) {
        b.onmouseenter = b.onfocus = () => fiche(t);
        b.onmouseleave = b.onblur = () => fiche(null);
        b.onclick = () => openBig(t.tile);
      } else {
        b.onfocus = () => bigFiche(t);
        b.onclick = () => bigFiche(t);
      }
      row.append(b);
    }
    host.append(row);
  }
  // Board coordinates: zone letters along one edge, column numbers along the other.
  for (const [y, zone] of zones.entries()) {
    const w = centre(p, -0.9, y);
    tags.append(coord(r.worldToScreen(w.x, w.y), zone, "zone"));
  }
  const cols = [...new Set(p.scene.cells.map((c) => c.x))];
  for (const x of cols) {
    const w = centre(p, x, -0.9);
    tags.append(coord(r.worldToScreen(w.x, w.y), String(x + p.firstColumn).padStart(2, "0"), "col"));
  }
  host.append(tags);
}

function coord(at: { x: number; y: number }, text: string, kind: string): HTMLElement {
  const s = document.createElement("span");
  s.className = `coord ${kind}`;
  s.style.left = `${at.x}px`;
  s.style.top = `${at.y}px`;
  s.textContent = text;
  return s;
}

/** The tile sheet takes the legend's place under the plan: it never covers a block. */
function fiche(t: Tile | null): void {
  const f = $("fiche");
  f.hidden = t === null;
  $("legend").hidden = t !== null;
  if (t !== null) f.innerHTML = ficheHtml(t);
}

function ficheHtml(t: Tile): string {
  const rows = POLLUTANTS.filter((p) => (t.pollutants[p] ?? 0) > 0)
    .map((p) => `<tr><th scope="row">${POLLUTANT_NAMES[p][lang]}</th><td>${t.pollutants[p]}</td></tr>`)
    .join("");
  const hot = over(t, level.map.threshold);
  return `<p class="f-id">${t.tile}<span>${TERRAIN_NAMES[t.terrain][lang]}</span></p><table>${rows || `<tr><th scope="row">Aucun polluant</th><td>0</td></tr>`}<tr class="sum"><th scope="row">Total</th><td>${total(t)}</td></tr></table><p class="f-state${hot ? " hot" : ""}">${hot ? warn + `Au-dessus du seuil (${level.map.threshold})` : `Sous le seuil (${level.map.threshold})`}</p>`;
}

function bigFiche(t: Tile): void {
  $("big-fiche").innerHTML = ficheHtml(t);
}

/** Legend: the real stain of each present pollutant, drawn once by a hidden instance of the same engine. */
async function legend(host: HTMLElement): Promise<void> {
  host.replaceChildren();
  const present = POLLUTANTS.filter((p) => shown.some((t) => (t.pollutants[p] ?? 0) > 0));
  let r: BiomeRenderer | null = null;
  const box = Object.assign(document.createElement("div"), { className: "offscreen" });
  document.body.append(box);
  try {
    if (!failPixi) r = await BiomeRenderer.create({ container: box, pixi: PIXI, catalog, assetPack: pack, background: "#ffffff" });
  } catch {
    r = null;
  }
  for (const p of present) {
    const li = document.createElement("li");
    const icon = document.createElement("canvas");
    icon.className = "stain";
    icon.width = 88;
    icon.height = 56;
    icon.setAttribute("aria-hidden", "true");
    li.append(icon, Object.assign(document.createElement("span"), { textContent: POLLUTANT_NAMES[p][lang] }));
    host.append(li);
    if (r === null) {
      icon.remove();
      continue;
    }
    const one = projectPlot({ threshold: 1, tiles: [{ tile: "A01", zone: "A", terrain: "rock", pollutants: { [p]: 12 } }] });
    r.setScene(one.scene, { ...OPTIONS, grid: false });
    r.setCamera({ scale: 2 });
    const c = centre(one, 0, 0);
    r.centerOn(c.x, c.y);
    // Copy in the same task as the render: the WebGL buffer is not preserved.
    const src = box.querySelector("canvas")!;
    const k = src.width / box.clientWidth;
    icon.getContext("2d")!.drawImage(src, (box.clientWidth / 2 - 44) * k, (box.clientHeight / 2 - 28) * k, 88 * k, 56 * k, 0, 0, 88, 56);
  }
  r?.destroy();
  box.remove();
  const li = document.createElement("li");
  li.className = "thr";
  li.innerHTML = `${warn}<span>Au-dessus du seuil</span>`;
  host.append(li);
}

async function mountSmall(): Promise<void> {
  small?.destroy();
  small = null;
  const p = plot!;
  try {
    if (failPixi) throw new Error("simulated");
    small = await BiomeRenderer.create({ container: $("canvas"), pixi: PIXI, catalog, assetPack: pack, background: "#ffffff" });
    small.setScene(p.scene, OPTIONS);
    frame(small, p, 3);
    overlay($("overlay"), small, p, true);
    $("fallback").hidden = true;
    $("overlay").hidden = false;
    $("grow").hidden = false;
    status(`PixiJS ${small.getPerformance().renderer}, échelle ${small.getCamera().scale}`);
  } catch {
    // PixiJS cannot start: the current accessible HTML plan takes its place (no V6 Canvas fallback).
    $("overlay").hidden = true;
    $("grow").hidden = true;
    $("fallback").hidden = false;
    $("fallback").innerHTML = `<p class="mute">Le plan dessiné n'a pas pu démarrer ; voici le plan en texte.</p>${p.zones
      .map(
        (z) =>
          `<div class="fb-row"><span class="fb-zone">${z}</span>${p.tiles
            .filter((t) => t.zone === z)
            .map((t) => `<span class="fb-tile${over(t, level.map.threshold) ? " hot" : ""}" style="background:var(--t-${t.terrain})">${over(t, level.map.threshold) ? warn : ""}<b>${t.tile}</b> ${total(t)}</span>`)
            .join("")}</div>`,
      )
      .join("")}`;
    status("PixiJS indisponible : plan HTML affiché");
  }
}

/** Only explicit data reaches updateCells, through the adapter's diff. */
function apply(tiles: Tile[]): void {
  shown = tiles;
  const next = projectPlot({ threshold: level.map.threshold, tiles }, lit, undefined, { decor });
  const change = diffPlot(plot, next);
  plot = next;
  for (const r of [small, big]) {
    if (r === null) continue;
    if (change.kind === "patch") r.updateCells(change.updates);
    else if (change.kind === "replace") r.setScene(change.scene, OPTIONS);
  }
  if (small !== null) overlay($("overlay"), small, plot, true);
  if (big !== null) overlay($("big-overlay"), big, plot, false);
  $("score").textContent = String(tiles.reduce((a, t) => a + total(t), 0));
}

function light(ids: string[]): void {
  lit = new Set(ids);
  apply(shown);
}

async function openBig(tile?: string): Promise<void> {
  const d = $("big") as HTMLDialogElement;
  d.showModal();
  big?.destroy();
  big = await BiomeRenderer.create({ container: $("big-canvas"), pixi: PIXI, catalog, assetPack: pack, background: "#ffffff" });
  big.setScene(plot!.scene, OPTIONS);
  frame(big, plot!, 6);
  overlay($("big-overlay"), big, plot!, false);
  big.on("cameraChange", () => overlay($("big-overlay"), big!, plot!, false));
  big.on("cellClick", (c) => {
    const t = c && shown.find((x) => x.tile === c.label);
    if (t) bigFiche(t);
  });
  await legend($("big-legend"));
  const t = shown.find((x) => x.tile === tile);
  if (t) {
    bigFiche(t);
    $("big-overlay").querySelector<HTMLElement>(`[data-tile="${t.tile}"]`)?.focus();
  }
}

/** Certification and treated values are two separate facts; the banner never merges them. */
function banner(): void {
  const treated = !$("treated").hidden;
  $("certified-text").textContent = treated
    ? "Le code est juste. Les taches suivent les valeurs traitées que le jeu a fournies."
    : "Le code est juste. Les relevés affichés restent ceux du départ : certifier n'est pas dépolluer.";
}

function status(s: string): void {
  $("status").textContent = s;
}

async function load(l: Level): Promise<void> {
  level = l;
  lit = new Set();
  shown = structuredClone(l.map.tiles);
  plot = projectPlot({ threshold: l.map.threshold, tiles: shown }, lit, undefined, { decor });
  $("num").textContent = `${l.act}.${l.order}`;
  $("goal").textContent = l.goal.fr.replace(/`/g, "");
  $("code").textContent = l.starter;
  $("threshold").innerHTML = `Seuil : <b>${l.map.threshold}</b> unités par tuile · ${shown.length} tuile${shown.length > 1 ? "s" : ""}`;
  $("score").textContent = String(shown.reduce((a, t) => a + total(t), 0));
  $("certified").hidden = $("treated").hidden = true;
  $("plot").classList.remove("is-certified");
  // Console lines that name tiles, as the game prints them; hovering one lights its tiles.
  $("console").innerHTML = shown
    .slice(0, 4)
    .map((t) => `<li tabindex="0" data-tiles="${t.tile}">Tile ${t.tile}, zone ${t.zone}: ${total(t)} units</li>`)
    .join("");
  for (const li of $("console").querySelectorAll<HTMLElement>("li")) {
    li.onmouseenter = li.onfocus = () => light([li.dataset.tiles!]);
    li.onmouseleave = li.onblur = () => light([]);
  }
  await mountSmall();
  await legend($("legend"));
  palettes();
}

function palettes(): void {
  $("palettes").innerHTML = `<table><thead><tr><th>Polluant</th><th>Plan (catalogue BiomeRenderer)</th><th>Flux, fiche (DESIGN.md)</th><th>Accord</th></tr></thead><tbody>${POLLUTANTS.map((p) => {
    const map = ((catalog.layers[p] as { color?: string } | undefined)?.color ?? "?").toLowerCase();
    const flux = token(p);
    return `<tr><th>${POLLUTANT_NAMES[p][lang]}</th><td><span class="sw" style="background:${map}"></span>${map}</td><td><span class="sw" style="background:${flux}"></span>${flux}</td><td>${map === flux ? "identique" : "différent"}</td></tr>`;
  }).join("")}</tbody></table>`;
}

async function main(): Promise<void> {
  const manifest = await (await fetch("./terrain/manifest.json")).json();
  manifest.pages = manifest.pages.map((pg: { src: string }) => ({ ...pg, src: new URL(`./terrain/${pg.src.replace(/^\.\//, "")}`, location.href).href }));
  pack = defineAssetPack(manifest);
  catalog = defineCatalog(substrateCatalog(lang) as Parameters<typeof defineCatalog>[0], pack);
  const sel = $("level") as HTMLSelectElement;
  sel.innerHTML = levels
    .filter((l) => l.map.tiles.length > 0)
    .map((l) => `<option value="${l.id}"${l.id === level.id ? " selected" : ""}>${l.act}.${l.order} ${l.title.fr} (${l.map.tiles.length} tuiles)</option>`)
    .join("");
  sel.onchange = () => void load(levels.find((l) => l.id === sel.value)!);
  $("b-cert").onclick = () => {
    $("certified").hidden = false;
    $("plot").classList.add("is-certified");
    banner();
  };
  $("b-treat").onclick = () => {
    // Example values supplied explicitly by the host; never inferred from certification or output.
    const first = shown.find((t) => total(t) > 0)?.tile;
    apply(shown.map((t) => ({ ...t, pollutants: Object.fromEntries(Object.entries(t.pollutants).map(([k, v]) => [k, t.tile === first ? 0 : Math.floor((v ?? 0) / 3)])) })));
    $("treated").hidden = false;
    banner();
  };
  $("b-reset").onclick = () => void load(level);
  $("b-fail").onclick = () => {
    failPixi = !failPixi;
    void load(level);
  };
  // Terrain decor (ADR 0021, 2026-12-14 amendment): on by default, ?decor=off to start without it.
  const decorBox = $("b-decor") as HTMLInputElement;
  decorBox.checked = decor;
  decorBox.onchange = () => {
    decor = decorBox.checked;
    apply(shown);
  };
  ($("b-palette") as HTMLInputElement).onchange = (e) => void ($("palettes").hidden = !(e.target as HTMLInputElement).checked);
  $("grow").onclick = () => void openBig();
  $("shrink").onclick = () => ($("big") as HTMLDialogElement).close();
  $("big").addEventListener("close", () => {
    big?.destroy();
    big = null;
    $("grow").focus();
  });
  await load(level);
  // Test hook for the browser checks (reduced motion), mock-up only.
  Object.assign(window, { __mock: { BiomeRenderer, PIXI, catalog: () => catalog, pack: () => pack, projectPlot, OPTIONS } });
  document.body.dataset.ready = "1";
}

void main();

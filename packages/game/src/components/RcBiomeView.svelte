<script lang="ts">
  import type { Tile, Lang } from "@zeroemit/levels";
  import { untrack } from "svelte";
  import { projectPlot, diffPlot, PLOT_OPTIONS, plotCatalog, type PlotProjection } from "../lib/biome-adapter.js";

  const hd = import.meta.env.VITE_RC_HD === "1";
  const options = hd ? { ...PLOT_OPTIONS, surfaceTint: "material" as const, tintOpacity: 0.8 } : PLOT_OPTIONS;

  interface Renderer {
    setScene(scene: unknown, options: unknown): unknown;
    updateCells(updates: unknown): unknown;
    destroy(): void;
  }
  interface Module {
    create(container: HTMLElement, catalogue: unknown): Promise<Renderer>;
  }
  let { tiles, threshold, lang, lit }: { tiles: readonly Tile[]; threshold: number; lang: Lang; lit: ReadonlySet<string> } = $props();
  let container: HTMLDivElement;
  let renderer = $state.raw<Renderer | null>(null);
  let failed = $state(false);
  let previous: PlotProjection | null = null;
  const projection = $derived(projectPlot({ tiles: $state.snapshot(tiles), threshold }, new Set(lit), "Zero Emit", { decor: hd }));

  $effect(() => {
    const base = plotCatalog(lang);
    const catalogue = hd ? { ...base,
      biomes: Object.fromEntries(Object.entries(base.biomes).map(([id, definition]) => [id, { ...definition, sprite: "ze-" + id }])),
      layers: Object.fromEntries(Object.entries(base.layers).map(([id, definition]) => [id, { ...definition, material: "ze-" + definition.sprite, materialSides: true, materialCorners: true }]))
    } : base;
    const target = container;
    let cancelled = false;
    let instance: Renderer | null = null;
    failed = false;
    previous = null;
    renderer = null;
    const modules = import.meta.glob<Module>("../rc-generated/biome.ts");
    const load = modules["../rc-generated/biome.ts"];
    if (!load) { failed = true; return; }
    // Keep ordinary wheel gestures native to the scrolling side panel. The
    // renderer cancels them at the canvas, so intercept them in capture.
    const scroll = (event: WheelEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) event.stopPropagation();
    };
    target.addEventListener("wheel", scroll, { capture: true, passive: true });
    load().then(module => module.create(target, catalogue)).then(next => {
      if (cancelled) { next.destroy(); return; }
      instance = next;
      // The detailed HTML map remains the keyboard-accessible alternative.
      target.querySelectorAll("canvas").forEach(canvas => {
        canvas.removeAttribute("tabindex");
        canvas.removeAttribute("aria-keyshortcuts");
      });
      try {
        const current = untrack(() => projection);
        next.setScene(current.scene, options);
        previous = current;
        renderer = next;
      } catch {
        next.destroy();
        instance = null;
        failed = true;
      }
    }).catch(() => { if (!cancelled) failed = true; });
    return () => {
      target.removeEventListener("wheel", scroll, true);
      cancelled = true;
      instance?.destroy();
    };
  });

  $effect(() => {
    const current = projection;
    if (!renderer) return;
    try {
      const change = diffPlot(previous, current);
      if (change.kind === "replace") renderer.setScene(change.scene, options);
      else if (change.kind === "patch") renderer.updateCells(change.updates);
      previous = current;
    } catch {
      renderer.destroy();
      renderer = null;
      failed = true;
    }
  });
</script>

<div class="rc-plot" bind:this={container} title={lang === "fr" ? "Alt + molette pour zoomer" : "Alt + scroll to zoom"} aria-hidden="true" data-renderer-ready={renderer !== null && !failed} hidden={failed}></div>
{#if failed}
  <p role="status">{lang === "fr" ? "Vue isométrique indisponible. La carte détaillée reste accessible." : "Isometric view unavailable. The detailed map remains accessible."}</p>
{/if}

<style>
  .rc-plot { width: 100%; height: 300px; position: relative; overflow: hidden; }
  .rc-plot[hidden] { display: none; }
</style>

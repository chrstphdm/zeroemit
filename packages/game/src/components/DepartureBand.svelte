<script lang="ts" module>
  /** One cell: 12px block and a 2px seam, four to a row. */
  const SIDE = 12;
  const STEP = 14;
  const GRID = 4 * STEP - 2;
</script>

<script lang="ts">
  import { POLLUTANTS, type Pollutant, type Tile } from "@zeroemit/levels";
  import { onMount } from "svelte";
  import { POLLUTANT_NAMES, TERRAIN_NAMES, t, type Lang } from "../lib/i18n.js";
  import { PIXELS } from "./Patterns.svelte";
  import TileDetail, { CELL, CELLS, entries } from "./TileDetail.svelte";

  interface Props {
    tiles: readonly Tile[];
    threshold: number;
    lang: Lang;
    /** Tiles named by the console line under the pointer or the focus. */
    lit: ReadonlySet<string>;
    /** The level was just certified: the plan clears, cell by cell. */
    cleaned?: boolean;
  }

  let { tiles, threshold, lang, lit, cleaned = false }: Props = $props();

  let reduced = $state(false);
  let section: HTMLElement;
  let defs: SVGSVGElement;

  onMount(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    reduced = media.matches;
    const onChange = (): void => void (reduced = media.matches);
    media.addEventListener("change", onChange);
    // The idle motion only runs while the plan is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting === true) defs.unpauseAnimations();
      else defs.pauseAnimations();
    });
    seen.observe(section);
    return () => {
      media.removeEventListener("change", onChange);
      seen.disconnect();
    };
  });

  function cellsOf(tile: Tile): (Pollutant | null)[] {
    const out: (Pollutant | null)[] = [];
    for (const [p, v] of entries(tile)) for (let i = 0; i < Math.ceil(v / CELL); i++) out.push(p);
    return [...out.slice(0, CELLS), ...Array<null>(Math.max(0, CELLS - out.length)).fill(null)];
  }

  function total(tile: Tile): number {
    return entries(tile).reduce((a, [, v]) => a + v, 0);
  }

  type Placed = { tile: Tile; cells: (Pollutant | null)[]; total: number; first: number };

  /** Zones in rows, tiles in columns by their number; `first` numbers the polluted cells for the clean-up. */
  const plan = $derived.by(() => {
    let order = 0;
    const placed = tiles.map((tile, i): Placed & { zone: string; col: number } => {
      const cells = cellsOf(tile);
      const first = order;
      order += cells.filter((c) => c !== null).length;
      const num = /^[A-Z](\d+)$/.exec(tile.tile)?.[1];
      return { tile, cells, total: total(tile), first, zone: tile.zone, col: num === undefined ? i + 1 : Number(num) };
    });
    const zones = [...new Set(placed.map((p) => p.zone))].sort();
    const cols = Math.max(1, ...placed.map((p) => p.col));
    const rows = zones.map((zone) => ({
      zone,
      slots: Array.from({ length: cols }, (_, c) => placed.find((p) => p.zone === zone && p.col === c + 1) ?? null),
    }));
    return { rows, cols, polluted: order };
  });

  const plotTotal = $derived(tiles.reduce((a, tile) => a + total(tile), 0));
  const present = $derived(POLLUTANTS.filter((p) => tiles.some((tile) => (tile.pollutants[p] ?? 0) > 0)));

  /** Threshold seam: after this many cells in reading order (1 cell = 5 units). */
  const seam = $derived(Math.round(threshold / CELL));
  const seamAt = $derived(seam >= 1 && seam <= CELLS ? { x: (((seam - 1) % 4) + 1) * STEP - 2, y: Math.floor((seam - 1) / 4) * STEP } : null);

  /** Polluted cells cleared so far by the clean-up. */
  let cleared = $state(0);
  $effect(() => {
    if (!cleaned) {
      cleared = 0;
      return;
    }
    // One step past the last cell, so its white flash goes too.
    const end = plan.polluted + 1;
    if (reduced) {
      cleared = end;
      return;
    }
    cleared = 0;
    const timer = setInterval(() => {
      cleared += 1;
      if (cleared >= end) clearInterval(timer);
    }, 45);
    return () => clearInterval(timer);
  });

  /** Polluted cells of a tile already cleared (each cell goes at the step after its flash). */
  function clearedIn(p: Placed): number {
    if (!cleaned) return 0;
    const own = p.cells.filter((c) => c !== null).length;
    return Math.max(0, Math.min(own, cleared - 1 - p.first));
  }

  /** What is left of a load once `done` of its `of` cells are cleared. */
  function left(load: number, done: number, of: number): number {
    return of === 0 ? load : Math.round(load * (1 - done / of));
  }

  const shown = $derived(cleaned ? left(plotTotal, Math.max(0, Math.min(plan.polluted, cleared - 1)), plan.polluted) : plotTotal);
  const done = $derived(cleaned && cleared > plan.polluted);

  function describe(p: Placed): string {
    const terrain = TERRAIN_NAMES[p.tile.terrain][lang];
    const list = entries(p.tile);
    const head = `${t(lang, "plotZone", { z: p.tile.zone })}, ${terrain}, ${t(lang, "plotTotal", { n: p.total })}`;
    if (list.length === 0) return `${head}, ${t(lang, "noPollutant")}`;
    return `${head}${lang === "fr" ? " :" : ":"} ${list.map(([q, v]) => `${POLLUTANT_NAMES[q][lang]} ${v}`).join(", ")}`;
  }
</script>

<!-- The live twins of the pixel patterns (Patterns.svelte), for the cells: they move by steps. -->
<svg class="defs" bind:this={defs} width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    {#each POLLUTANTS as p (p)}
      {@const d = PIXELS[p]}
      <pattern id="pxl-{p}" width={d.size} height={d.size} patternUnits="userSpaceOnUse">
        <rect width={d.size} height={d.size} fill={d.bg} />
        {#each d.px as [x, y], k (k)}<rect {x} {y} width="1" height="1" fill={d.fg} />{/each}
        {#if d.live !== null && !reduced}
          <animateTransform attributeName="patternTransform" type="translate" values={d.live.values} dur={d.live.dur} calcMode="discrete" repeatCount="indefinite" />
        {/if}
      </pattern>
    {/each}
  </defs>
</svg>

<section class="band" aria-labelledby="plot-title" bind:this={section}>
  <div class="head">
    <div>
      <h2 id="plot-title">{t(lang, "plot")}</h2>
      <p class="meta"><span class="mono">{tiles.length}</span> {t(lang, tiles.length > 1 ? "tiles" : "tile")} · {t(lang, "threshold")} <span class="mono">{threshold}</span></p>
    </div>
    <p class="score" class:zero={shown === 0}>
      <span class="score-num">{shown}</span>
      <span class="score-label">{t(lang, "plotUnits")}</span>
    </p>
  </div>
  {#if done}<p class="visually-hidden" role="status">{t(lang, "plotCleaned")}</p>{/if}

  <div class="board" style:--cols={plan.cols}>
    {#each plan.rows as row (row.zone)}
      <div class="row" role="group" aria-label={t(lang, "plotZone", { z: row.zone })}>
        <span class="zone" aria-hidden="true">{row.zone}</span>
        {#each row.slots as slot, c (c)}
          {#if slot === null}
            <span class="hole" aria-hidden="true"></span>
          {:else}
            <div class="slot" style:--col={c}>
              <button
                type="button"
                class="tile"
                class:lit={lit.has(slot.tile.tile)}
                style:--tint="var(--t-{slot.tile.terrain})"
                aria-describedby="tile-{slot.tile.tile}-text"
              >
                <span class="id">{slot.tile.tile}</span>
                <span class="sum">{left(slot.total, clearedIn(slot), slot.cells.filter((c) => c !== null).length)}</span>
                <svg class="cells" width={GRID} height={GRID} viewBox="0 0 {GRID} {GRID}" aria-hidden="true">
                  {#each slot.cells as cell, i (i)}
                    {@const x = (i % 4) * STEP}
                    {@const y = Math.floor(i / 4) * STEP}
                    {@const n = cell === null ? -1 : slot.first + slot.cells.slice(0, i).filter((q) => q !== null).length}
                    {@const gone = cell !== null && cleaned && n < cleared - 1}
                    {@const flash = cell !== null && cleaned && n === cleared - 1}
                    {#if cell === null || gone}
                      <rect {x} {y} width={SIDE} height={SIDE} fill="rgb(27 35 48 / 0.07)" />
                      <rect {x} {y} width={SIDE} height="1" fill="rgb(27 35 48 / 0.16)" />
                      <rect {x} {y} width="1" height={SIDE} fill="rgb(27 35 48 / 0.16)" />
                    {:else}
                      <rect {x} {y} width={SIDE} height={SIDE} fill={flash ? "#ffffff" : `url(#pxl-${cell})`} />
                      <rect {x} {y} width={SIDE} height="1" fill="rgb(255 255 255 / 0.5)" />
                      <rect {x} {y} width="1" height={SIDE} fill="rgb(255 255 255 / 0.5)" />
                      <rect {x} y={y + SIDE - 1} width={SIDE} height="1" fill="rgb(27 35 48 / 0.35)" />
                      <rect x={x + SIDE - 1} {y} width="1" height={SIDE} fill="rgb(27 35 48 / 0.35)" />
                    {/if}
                  {/each}
                  {#if seamAt !== null}<rect class="seam" x={seamAt.x} y={seamAt.y - 1} width="2" height={SIDE + 2} />{/if}
                </svg>
                <span class="terrain">{TERRAIN_NAMES[slot.tile.terrain][lang]}</span>
              </button>
              <div class="pop" aria-hidden="true"><TileDetail tile={slot.tile} {lang} /></div>
              <span class="visually-hidden" id="tile-{slot.tile.tile}-text">{describe(slot)}</span>
            </div>
          {/if}
        {/each}
      </div>
    {/each}
  </div>

  <ul class="legend" aria-label={t(lang, "legend")}>
    {#each present as p (p)}
      <li><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" fill="url(#pxs-{p})" /></svg>{POLLUTANT_NAMES[p][lang]}</li>
    {/each}
    {#if seamAt !== null}
      <li><svg viewBox="0 0 10 10" aria-hidden="true"><rect x="4" width="2" height="10" fill="var(--ink)" /></svg>{t(lang, "thresholdMark", { n: threshold })}</li>
    {/if}
  </ul>
</section>

<style>
  .defs {
    position: absolute;
  }

  .band {
    padding: 16px 20px 14px;
  }

  .head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  h2 {
    font-size: 14px;
    font-weight: 600;
  }

  .meta {
    margin-top: 2px;
    font-size: 13px;
    color: var(--mute);
  }

  .mono {
    font-family: var(--font-code);
  }

  /* The plot's pollution as a score to bring down to 0. */
  .score {
    display: grid;
    justify-items: end;
    line-height: 1;
  }

  .score-num {
    font: 400 28px/1 var(--font-pixel);
    font-variant-numeric: tabular-nums;
    color: var(--ink);
  }

  .score.zero .score-num {
    color: var(--treated-deep);
  }

  .score-label {
    margin-top: 4px;
    font-size: 12px;
    color: var(--ink2);
  }

  /* The board: one ink frame, tiles set in it with a 2px ink seam. */
  .board {
    display: grid;
    gap: 2px;
    width: max-content;
    max-width: 100%;
    padding: 2px;
    background: var(--ink);
  }

  .row {
    position: relative;
    --zone: 22px;
    --seam: 2px;
    display: grid;
    grid-template-columns: var(--zone) repeat(var(--cols), minmax(0, 92px));
    gap: var(--seam);
  }

  .zone {
    display: grid;
    place-items: center;
    background: var(--ink);
    color: #c3ccd7;
    font: 400 14px/1 var(--font-pixel);
  }

  .hole {
    background: var(--ground);
    box-shadow:
      inset 2px 2px 0 rgb(27 35 48 / 0.12),
      inset -2px -2px 0 rgb(255 255 255 / 0.6);
  }

  .tile {
    position: relative;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: baseline;
    row-gap: 6px;
    width: 100%;
    padding: 7px 8px 6px;
    border: 0;
    border-radius: 0;
    background: var(--tint);
    box-shadow:
      inset 2px 2px 0 rgb(255 255 255 / 0.55),
      inset -2px -2px 0 rgb(27 35 48 / 0.14);
    text-align: left;
    cursor: default;
    transition:
      transform 0.12s steps(2, end),
      box-shadow 0.12s steps(2, end);
  }

  .tile:hover {
    transform: translateY(-2px);
    box-shadow:
      inset 2px 2px 0 rgb(255 255 255 / 0.55),
      inset -2px -2px 0 rgb(27 35 48 / 0.14),
      0 2px 0 var(--ink);
  }

  /* Named by a console line: lifted off the board (The Lift Means Named Rule). */
  .tile.lit {
    z-index: 2;
    transform: translateY(-4px);
    box-shadow:
      inset 2px 2px 0 rgb(255 255 255 / 0.55),
      inset -2px -2px 0 rgb(27 35 48 / 0.14),
      0 0 0 3px var(--ink),
      0 7px 0 rgb(27 35 48 / 0.35);
  }

  .tile:focus-visible {
    z-index: 3;
    outline: 3px solid var(--act);
    outline-offset: 2px;
  }

  .id {
    font: 600 13px/1 var(--font-code);
  }

  .sum {
    font: 400 13px/1 var(--font-pixel);
    font-variant-numeric: tabular-nums;
    color: var(--ink2);
  }

  .cells {
    grid-column: 1 / -1;
    display: block;
    shape-rendering: crispEdges;
  }

  .seam {
    fill: var(--ink);
  }

  .terrain {
    grid-column: 1 / -1;
    font-size: 12px;
    line-height: 1;
    color: var(--ink2);
  }

  .pop {
    position: absolute;
    z-index: 5;
    top: calc(100% + 8px);
    /* Anchor to the tile, shifting the last cards left to stay inside the row.
       A short row still has room for a card in the wider side panel. */
    --card: 196px;
    --stride: calc((100% - var(--zone)) / var(--cols));
    left: clamp(0px, var(--zone) + var(--seam) + var(--col) * var(--stride), 100% - var(--card));
    width: var(--card);
    padding: 12px;
    border: 1px solid var(--hair);
    border-radius: var(--radius);
    background: var(--paper);
    box-shadow: var(--shadow-pop);
    font-size: 13px;
    opacity: 0;
    visibility: hidden;
    transform: translateY(-4px);
    transition:
      opacity 0.15s,
      transform 0.2s var(--ease-out),
      visibility 0.15s;
    pointer-events: none;
  }

  .slot:hover .pop,
  .slot:focus-within .pop {
    opacity: 1;
    visibility: visible;
    transform: none;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-top: 12px;
    font-size: 12px;
    color: var(--ink2);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .legend svg {
    width: 10px;
    height: 10px;
    flex: none;
    shape-rendering: crispEdges;
  }

  @media (prefers-reduced-motion: reduce) {
    .tile {
      transition: none;
    }
  }
</style>

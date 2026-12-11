<script lang="ts">
  import { POLLUTANTS, type Tile } from "@zeroemit/levels";
  import { POLLUTANT_NAMES, TERRAIN_NAMES, t, type Lang } from "../lib/i18n.js";
  import { pollutantFill } from "./Patterns.svelte";
  import TileDetail, { BAR_FULL, entries } from "./TileDetail.svelte";

  interface Props {
    tiles: readonly Tile[];
    threshold: number;
    lang: Lang;
    /** Tiles named by the console line under the pointer or the focus. */
    lit: ReadonlySet<string>;
  }

  let { tiles, threshold, lang, lit }: Props = $props();


  function describe(tile: Tile): string {
    const list = entries(tile);
    const terrain = TERRAIN_NAMES[tile.terrain][lang];
    if (list.length === 0) return `${terrain}, ${t(lang, "noPollutant")}`;
    return `${terrain}, ${list.map(([p, v]) => `${POLLUTANT_NAMES[p][lang]} ${v}`).join(", ")}`;
  }

  const present = $derived(POLLUTANTS.filter((p) => tiles.some((tile) => (tile.pollutants[p] ?? 0) > 0)));
</script>

<section class="band" aria-labelledby="plot-title">
  <div class="head">
    <h2 id="plot-title">{t(lang, "plot")}</h2>
    <span class="meta"><span class="mono">{tiles.length}</span> {t(lang, tiles.length > 1 ? "tiles" : "tile")} · {t(lang, "threshold")} <span class="mono">{threshold}</span></span>
  </div>
  <ul class="chips">
    {#each tiles as tile (tile.tile)}
      {@const list = entries(tile)}
      <li class="slot">
        <button
          type="button"
          class="chip"
          class:lit={lit.has(tile.tile)}
          style:--tint="var(--t-{tile.terrain})"
          aria-describedby="tile-{tile.tile}-text"
        >
          <span class="id">{tile.tile}</span>
          <span class="terrain">{TERRAIN_NAMES[tile.terrain][lang]}</span>
          <svg class="bar" viewBox="0 0 {BAR_FULL} 8" preserveAspectRatio="none" aria-hidden="true">
            <rect width={BAR_FULL} height="8" rx="2" fill="rgb(27 35 48 / 0.08)" />
            {#each list as [p, v], i (p)}
              {@const before = list.slice(0, i).reduce((a, [, w]) => a + w, 0)}
              {#if before < BAR_FULL}
                <rect x={before} width={Math.min(v, BAR_FULL - before)} height="8" fill={pollutantFill(p)} />
              {/if}
            {/each}
          </svg>
        </button>
        <div class="pop" aria-hidden="true"><TileDetail {tile} {lang} /></div>
        <span class="visually-hidden" id="tile-{tile.tile}-text">{describe(tile)}</span>
      </li>
    {/each}
  </ul>
  {#if present.length > 0}
    <ul class="legend" aria-label={t(lang, "legend")}>
      {#each present as p (p)}
        <li><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" rx="2" fill={pollutantFill(p)} /></svg>{POLLUTANT_NAMES[p][lang]}</li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .band {
    padding: 16px 20px 14px;
  }

  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }

  h2 {
    font-size: 14px;
    font-weight: 600;
  }

  .meta {
    font-size: 13px;
    color: var(--mute);
  }

  .mono {
    font-family: var(--font-code);
  }

  .chips {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
    gap: 8px;
  }

  .slot {
    position: relative;
  }

  .chip {
    position: relative;
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: baseline;
    column-gap: 8px;
    row-gap: 6px;
    width: 100%;
    padding: 8px 10px 9px;
    border: 1.5px solid var(--ink);
    border-radius: 8px;
    background: var(--tint);
    text-align: left;
    cursor: default;
    transition:
      transform 0.25s var(--ease-out),
      box-shadow 0.25s var(--ease-out),
      outline-color 0.25s;
    outline: 3px solid transparent;
    outline-offset: 1px;
  }

  .chip.lit {
    transform: translateY(-2px);
    outline-color: var(--ink);
    box-shadow: 0 6px 14px rgb(27 35 48 / 0.18);
  }

  .chip:focus-visible {
    outline: 3px solid var(--act);
    outline-offset: 2px;
  }

  .id {
    font: 600 14px/1 var(--font-code);
  }

  .terrain {
    font-size: 12px;
    line-height: 1;
    color: var(--ink2);
    justify-self: end;
  }

  .bar {
    grid-column: 1 / -1;
    width: 100%;
    height: 8px;
    display: block;
  }


  .pop {
    position: absolute;
    z-index: 5;
    top: calc(100% + 8px);
    left: 0;
    width: 196px;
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

  .legend svg {
    width: 10px;
    height: 10px;
    flex: none;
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
</style>

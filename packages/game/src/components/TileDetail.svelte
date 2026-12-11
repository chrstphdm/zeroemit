<script lang="ts" module>
  import { POLLUTANTS, type Pollutant, type Tile } from "@zeroemit/levels";

  /** 1 cell = 5 units, 16 cells (docs/12-ecran-de-jeu.md, section 6). */
  export const CELL = 5;
  export const CELLS = 16;
  /** A pollution bar is full at this load. */
  export const BAR_FULL = CELL * CELLS;

  /** The tile's pollutants, in glossary order, without zeros. */
  export function entries(tile: Tile): [Pollutant, number][] {
    return POLLUTANTS.flatMap((p): [Pollutant, number][] => {
      const v = tile.pollutants[p];
      return v === undefined || v === 0 ? [] : [[p, v]];
    });
  }

  function cells(tile: Tile): (Pollutant | null)[] {
    const out: (Pollutant | null)[] = [];
    for (const [p, v] of entries(tile)) for (let i = 0; i < Math.ceil(v / CELL); i++) out.push(p);
    return [...out.slice(0, CELLS), ...Array<null>(Math.max(0, CELLS - out.length)).fill(null)];
  }
</script>

<script lang="ts">
  import { POLLUTANT_NAMES, TERRAIN_NAMES, t, type Lang } from "../lib/i18n.js";
  import { pollutantFill } from "./Patterns.svelte";

  let { tile, lang }: { tile: Tile; lang: Lang } = $props();
  const list = $derived(entries(tile));
</script>

<!-- The detail of one reading: shown in a popover, so hidden from assistive tech (each owner gives its own text). -->
<p class="pop-title"><span class="mono">{tile.tile}</span> · zone <span class="mono">{tile.zone}</span> · {TERRAIN_NAMES[tile.terrain][lang]}</p>
<div class="grid">
  {#each cells(tile) as cell, i (i)}
    <svg viewBox="0 0 14 14"><rect width="14" height="14" rx="3" fill={cell === null ? "#eef2f5" : pollutantFill(cell)} /></svg>
  {/each}
</div>
{#if list.length === 0}
  <p class="none">{t(lang, "noPollutant")}</p>
{:else}
  <dl>
    {#each list as [p, v] (p)}
      <div><dt><svg viewBox="0 0 10 10"><rect width="10" height="10" rx="2" fill={pollutantFill(p)} /></svg>{POLLUTANT_NAMES[p][lang]}</dt><dd class="mono">{v}</dd></div>
    {/each}
  </dl>
{/if}
<p class="unit">{t(lang, "cellUnit")}</p>

<style>
  .mono {
    font-family: var(--font-code);
  }

  .pop-title {
    font-weight: 500;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(4, 14px);
    gap: 3px;
    margin: 10px 0;
  }

  .grid svg {
    width: 14px;
    height: 14px;
    display: block;
  }

  dl {
    display: grid;
    gap: 2px;
    margin: 0;
  }

  dl div {
    display: flex;
    justify-content: space-between;
  }

  dt {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  dt svg {
    width: 10px;
    height: 10px;
    flex: none;
  }

  dd {
    margin: 0;
  }

  .none,
  .unit {
    color: var(--mute);
  }

  .unit {
    margin-top: 8px;
    font-size: 12px;
  }
</style>

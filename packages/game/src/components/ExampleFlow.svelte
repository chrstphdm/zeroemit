<script lang="ts" module>
  import type { SimClient } from "../lib/sim-client.js";
  import { levelsOfAct } from "../lib/levels.js";
  import { projectTreatedTiles } from "../lib/treated-tiles.js";

  // Run once, independently of the editor, score, and the player's replay.
  async function example(sim: SimClient) {
    const lesson = levelsOfAct(4).find(l => l.level.id === "first-treatment");
    if (!lesson) return null;
    const run = await sim.run(lesson.solution, lesson.files, 0, lesson.level.checks);
    if (run.kind !== "done" || run.result.status !== "success" || run.checks.some(c => !c.ok)) return null;
    const { nodes, edges } = run.result.trace.graph;
    if (nodes.map(n => n.kind).join("/") !== "fromPath/SIEVE/view" || edges.length !== 2 ||
        !nodes.slice(1).every((n, i) => edges.some(e => e.from === nodes[i]?.id && e.to === n.id))) return null;
    const initial = lesson.level.map.tiles;
    const tiles = projectTreatedTiles(initial, run.result).flatMap((t, i) => {
      const total = initial[i]?.pollutants.plastics;
      const n = t.pollutants.plastics;
      if (initial[i] === t || total === undefined || n === undefined || !run.result.viewLines.includes(String(n))) return [];
      return [{ id: t.tile, terrain: t.terrain, total, n }];
    });
    return { nodes, tiles };
  }
  let cached: ReturnType<typeof example> | undefined;
</script>

<script lang="ts">
  import { t, TERRAIN_NAMES, type Lang } from "../lib/i18n.js";

  let { sim, lang }: { sim: SimClient; lang: Lang } = $props();
  const result = $derived(cached ??= example(sim));
  let index = $state(0);
  let selected = $state(0);
  const explanations = ["demoRead", "demoSieve", "demoView"] as const;
  const labels = ["demoInput", "demoTask", "demoOutput"] as const;
</script>

<section class="example" aria-label={t(lang, "demoSource")}>
  <header>
    <h2>{t(lang, "demo")}</h2>
    <span>{t(lang, "demoSource")}</span>
  </header>
  {#await result}
    <p>…</p>
  {:then data}
    {@const tile = data?.tiles[index]}
    {#if data && tile}
      <ol aria-label={t(lang, "demoSteps")}>
        {#each data.nodes as node, i (node.id)}
          <li>
            <button type="button" class="step" aria-pressed={selected === i} onclick={() => selected = i}>
              <code>{node.kind}</code>
              <svg width="38" height="38" viewBox="-20 -20 40 40" aria-hidden="true">
                <circle r="19" fill="var(--ink)" />
                <g fill="none" stroke="white" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                  {#if node.kind === "fromPath"}
                    <path d="M0 7V-6M-5 -1L0 -6L5 -1"/>
                  {:else if node.kind === "SIEVE"}
                    <path d="M-9 -5H9L4 2H-4ZM-4 6h.1M0 6h.1M4 6h.1" />
                  {:else}
                    <path d="M-9 0Q0 -9 9 0Q0 9 -9 0Z"/><circle fill="white" r="1.6"/>
                  {/if}
                </g>
              </svg>
              {t(lang, labels[i]!)}
            </button>
          </li>
        {/each}
      </ol>
      <p class="explain" aria-live="polite">{t(lang, explanations[selected]!)}</p>
      <div class="readings">
        <div role="group" aria-label={t(lang, "demoTiles")}>
          {#each data.tiles as reading, i (reading.id)}
            <button type="button" class={reading.terrain} aria-pressed={i === index}
              onclick={() => index = i}>{reading.id}</button>
          {/each}
        </div>
        <p aria-live="polite" aria-atomic="true">
          {t(lang, "demoAmount", { terrain: TERRAIN_NAMES[tile.terrain][lang] })}
          <strong>{t(lang, "demoUnits", { n: tile.n, total: tile.total })}</strong>
        </p>
      </div>
    {:else}
      <p>{t(lang, "demoError")}</p>
    {/if}
  {:catch}
    <p>{t(lang, "demoError")}</p>
  {/await}
</section>

<style>
  .example { width:100%; container-type: inline-size; color: var(--ink); }
  header, .readings { display:flex; align-items:center; justify-content:space-between; gap: 8px; flex-wrap:wrap; }
  h2 { font-size: 19px; font-weight: 600; }
  header span, p { font-size: 14px; color: var(--ink2); }
  ol { display: grid; grid-template-columns: repeat(3, 1fr); margin: 6px 0; padding-block: 4px; background: var(--flow-grid); }
  li { position:relative; display:grid; justify-items:center; }
  .step { display:grid; justify-items:center; gap:4px; font-size: 15px; cursor:pointer; padding:0 6px; border:none; background:none; }
  .step:hover > svg > circle, .step[aria-pressed=true] > svg > circle { fill:var(--act); }
  .step[aria-pressed=true] code { color:var(--act); text-decoration:underline; text-underline-offset:3px; }
  .explain { min-height:3em; font-size:15px; color:var(--ink); margin-bottom:8px; }
  li:not(:last-child)::before, li:not(:last-child)::after {
    content: ""; position: absolute; top: 50%; left: 50%; background: var(--channel);
    pointer-events:none; width: 100%; height: 5px; transform: translateY(-50%);
  }
  li:not(:last-child)::after { left: 100%; width: 12px; height: 16px; clip-path: polygon(0 0,100% 50%,0 100%); }
  code { font: 600 14px/1.5 var(--font-code); }
  svg { position:relative; }
  strong { display:block; color:var(--ink); font-size:17px; }
  .readings { justify-content: start; gap: 14px; }
  [role="group"] { display: flex; gap:6px; }
  .readings button { font: 600 14px var(--font-code); background:var(--t-sand); border:2px solid transparent; border-radius: 6px; padding: 8px; cursor:pointer; }
  .readings .clay { background:var(--t-clay); }
  .readings button[aria-pressed=true] { border-color:var(--ink); box-shadow:0 2px var(--ink); }
  .readings button:hover { border-color:var(--act); }
  @container (max-width: 380px) {
    h2 { font-size:16px; }
    ol { margin: 6px 0; }
    .step, header span, p {font-size:13px;}
    .readings { gap:8px; }
    code {font-size:12px;}
    strong {font-size:15px;}
  }
</style>

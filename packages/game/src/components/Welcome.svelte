<script lang="ts">
  import type { Level } from "@zeroemit/levels";
  import { onMount, tick } from "svelte";
  import { t, levelsCertified, routeNote, type Lang } from "../lib/i18n.js";
  import { levelsOfAct, PROLOGUE as scenes } from "../lib/levels.js";
  import type { SimClient } from "../lib/sim-client.js";
  import { illustrations } from "../lib/prologue.js";
  import Language from "./Language.svelte";
  import Icon from "./Icon.svelte";
  import FirstTile from "./FirstTile.svelte";
  import ExampleFlow from "./ExampleFlow.svelte";

  let { lang, level, count, returning, persistent, sim, onlang, onenter }: {
    lang: Lang;
    level: Level;
    count: number;
    returning: boolean;
    persistent: boolean;
    sim: SimClient;
    onlang: (lang: Lang) => void;
    onenter: () => void;
  } = $props();

  const first = levelsOfAct(1)[0]?.level;
  const tile = first?.map.tiles[0];
  let page = $state(0);
  const scene = $derived(scenes[page]!);
  const art = $derived(illustrations.get(scene.id));
  const last = $derived(page === scenes.length - 1);
  let title: HTMLHeadingElement;
  onMount(() => title.focus({ preventScroll: true }));

  async function turn(next: number) {
    if (next < 0 || next >= scenes.length || next === page) return;
    page = next;
    await tick();
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function keys(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      void turn(page + (e.key === "ArrowRight" ? 1 : -1));
    }
  }
</script>

<svelte:window onkeydown={keys} />
<main class="welcome" aria-labelledby="welcome-title">
  <header>
    <div class="brand">Zero Emit</div>
    <Language {lang} {onlang} />
    {#if !last}
      <button class="go direct" type="button" onclick={onenter}>
        {t(lang, returning ? "welcomeResume" : "welcomeStart")} {level.act}.{level.order}
        <Icon name="arrow" size={18} />
      </button>
    {/if}
  </header>
  {#if art}
    <img class="panorama" src={art} alt="" />
  {:else if first && tile && tile.pollutants.oil !== undefined}
    {@const route = routeNote(lang, first)}
    <figure>
      <div class="sketch"><FirstTile id={tile.tile} /></div>
      <figcaption>
        <strong>{t(lang, "welcomeTile", { id: tile.tile })}</strong>
        <span>{t(lang, "welcomeOil", { n: tile.pollutants.oil })}</span>
        {#if route}<span>{route}</span>{/if}
      </figcaption>
    </figure>
  {/if}
  <div class="scene">
    <article>
      <h1 id="welcome-title" tabindex="-1" bind:this={title}>
        <span class="visually-hidden">{t(lang, "prologue")} {page+1}/{scenes.length} · </span>
        {scene.title[lang]}
      </h1>
      {#each scene.paragraphs as paragraph}
        <p>{paragraph[lang]}</p>
      {/each}
    </article>
    <ExampleFlow {lang} {sim} />
  </div>
  <footer>
    <nav aria-label={t(lang, "prologue")}>
      {#each scenes as item, i}
        <button type="button" aria-current={page === i ? "step" : undefined}
          aria-label="{i+1} · {item.title[lang]}" onclick={() => turn(i)}>{String(i+1).padStart(2, "0")}</button>
      {/each}
    </nav>
    <div class="progress">
      {#if count > 0}<strong>{levelsCertified(lang, count)}</strong>{/if}
      <span>{t(lang, persistent ? "welcomeSaved" : "storageOff")}</span>
    </div>
    {#if page > 0}
      <button class="back" type="button" onclick={() => turn(page-1)}>{t(lang, "previousPage")}</button>
    {/if}
    {#if last}
      <button class="pill go" type="button" onclick={onenter}>
        {t(lang, returning ? "welcomeResume" : "welcomeStart")} {level.act}.{level.order}
        <Icon name="arrow" size={18} />
      </button>
    {:else}
      <button class="pill next" type="button" onclick={() => turn(page+1)}>
        {t(lang, "nextPage")} <Icon name="arrow" size={18} />
      </button>
    {/if}
  </footer>
</main>

<style>
  .welcome {
    --gutter: max(5vw, (100vw - 1300px) / 2);
    min-height: 100svh;
    display: grid;
    grid-template-rows: auto minmax(210px, 1fr) auto auto;
    background: var(--paper);
  }
  header, footer {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-inline: var(--gutter);
    min-height: clamp(62px, 8svh, 80px);
  }
  button { cursor:pointer; }
  .brand { margin-right:auto; font-size:26px; font-weight:700; letter-spacing:-.04em; }
  .direct, .back {
    display:flex;
    align-items:center;
    gap:8px;
    background:none;
    border:0;
    font-size:16px;
    font-weight:600;
    min-height:42px;
    padding:0;
  }
  .direct:hover, .back:hover { text-decoration:underline; text-underline-offset:4px; }
  .panorama, figure { height:0; min-height:100%; width:100%; }
  .panorama { object-fit:cover; object-position:50% 56%; }
  figure {
    margin:0;
    display:flex;
    justify-content:center;
    align-items:center;
    background:var(--flow-grid), var(--wash);
    gap:3vw;
    font-size:clamp(16px,1.55vw,24px);
  }
  .sketch { width: min(36vw, 48svh, 420px); }
  figcaption { display:grid; }
  figcaption strong {font:600 1.4em var(--font-code); margin-bottom:6px;}
  figcaption span:last-child, .progress { color:var(--ink2); }
  .scene {
    display: grid;
    align-items: center;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    gap: 6vw;
    padding: clamp(24px, 4svh, 58px) var(--gutter);
  }
  h1 {
    font-size:clamp(30px, 3.05vw, 48px);
    line-height:1.08;
    font-weight:650;
    letter-spacing:-.025em;
    text-wrap:balance;
    outline:none;
  }
  article p { max-width: 62ch; font-size:clamp(17px,1.34vw,21px); line-height:1.45; margin-top:.7em; }
  footer { border-top: 1px solid var(--hair); padding-block: 14px; }
  .progress { margin-right:auto; font-size:14px; }
  .progress strong { margin-right:12px; }
  nav { display:flex; gap:8px; }
  nav button {
    background:none;
    padding:0;
    width:40px;
    height:40px;
    border:none;
    color:var(--ink2);
    font:500 15px var(--font-code);
    border-bottom:3px solid var(--hair);
  }
  nav button:hover, nav button[aria-current] { color:var(--ink); border-color:var(--act); font-weight:700; }
  .next { background:var(--ink); color:white; min-width:125px; justify-content:space-between; }
  .next:hover:not(:disabled) { background:var(--act); border-color:var(--act); }
  @media (max-height:720px) and (min-width:861px) {
    .welcome { grid-template-rows: auto minmax(160px, 1fr) auto auto; }
    .scene { padding-block:14px; }
    article p { font-size:16px; margin-top:8px; }
    h1 { font-size:30px; }
    .sketch {width:200px;}
    footer {padding-block:10px;}
  }
  @media (max-width:860px) {
    .welcome { grid-template-rows:auto 28svh auto auto; }
    .scene {grid-template-columns: minmax(0,1fr); gap:22px;}
    .panorama { object-position:65% 50%; }
    header, footer { gap:10px; }
    .brand {font-size:21px;}
    .direct, .back {font-size:14px;}
    footer { flex-wrap:wrap; justify-content:flex-end; }
    nav { margin-right:auto; gap:2px; }
    .progress {order:1; width:100%; }
    nav button {width:32px; font-size:14px;}
    figcaption {max-width:48vw;}
  }
  @media (max-width:440px) {
    header { flex-wrap:wrap; padding-block:8px; }
    .direct :global(svg) { display:none; }
    footer { display:grid; grid-template-columns:1fr auto auto; }
    nav {grid-column:span 3; justify-self:center; margin:0;}
    .progress {grid-column:span 3; text-align:center; margin:0;}
    .back {grid-column:1;}
    .pill { grid-column:3; min-width:0; padding-inline:12px; }
    .scene { padding-block:18px; }
    article p {font-size:16px;}
  }
</style>

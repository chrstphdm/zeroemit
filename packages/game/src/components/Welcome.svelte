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

  let { lang, level, count, returning, persistent, sim, onlang, onenter, onupdate }: {
    lang: Lang;
    level: Level;
    count: number;
    returning: boolean;
    persistent: boolean;
    sim: SimClient;
    onlang: (lang: Lang) => void;
    onenter: () => void;
    onupdate: (() => void) | null;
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
    <div class="brand">Zero Emit{import.meta.env.VITE_PUBLIC_BETA === "1" ? " · " + t(lang, "beta") : ""}</div>
    {#if onupdate}
      <div class="update" role="status">
        {t(lang, "updateReady")}
        <button type="button" class="pill" onclick={onupdate}>{t(lang, "updateApply")}</button>
      </div>
    {/if}
    <Language {lang} {onlang} />
    {#if !last}
      <button class="go direct" type="button" onclick={onenter}>
        {t(lang, returning ? "welcomeResume" : "welcomeStart")} {level.act}.{level.order}
        <Icon name="arrow" size={18} />
      </button>
    {/if}
  </header>
  {#if art}
    <div class="panorama" data-scene={scene.id}>
      <img src={art} alt="" />
    </div>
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
  <article class:sieve={scene.id === "sieve"}>
    <h1 id="welcome-title" tabindex="-1" bind:this={title}>
      <span class="visually-hidden">{t(lang, "prologue")} {page+1}/{scenes.length} · </span>
      {scene.title[lang]}
    </h1>
    <div class="copy">
      {#each scene.paragraphs as paragraph}
        <p>{paragraph[lang]}</p>
      {/each}
    </div>
    {#if scene.id === "sieve"}
      <ExampleFlow {lang} {sim} />
    {/if}
  </article>
  <footer>
    <nav aria-label={t(lang, "prologue")}>
      {#each scenes as item, i}
        {@const number = String(i + 1).padStart(2, "0")}
        <button type="button" aria-current={page === i ? "step" : undefined}
          aria-label="{number} · {item.title[lang]}" onclick={() => turn(i)}>{number}</button>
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
  .update { display:flex; align-items:center; gap:12px; font-size:14px; }
  header:has(.update) { flex-wrap:wrap; padding-block:8px; }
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
  .panorama { overflow:hidden; }
  .panorama img { display:block; width:100%; height:100%; object-fit:cover; object-position:50% 56%; }
  .panorama[data-scene="workshop"] img { image-rendering: pixelated; object-position:50% 46%; }
  .panorama[data-scene="valley"] img { transform:scale(1.45); transform-origin:0 40%; }
  .panorama[data-scene="bank"] img { object-position:50% 100%; transform:scale(1.65); transform-origin:right bottom; }
  .panorama[data-scene="factory"] img { object-position:50% 30%; transform:scale(1.7); transform-origin:right 38%; }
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
  article {
    display: grid;
    align-items: center;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 6vw;
    padding: clamp(24px, 4svh, 58px) var(--gutter);
  }
  .sieve {
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    row-gap: 12px;
  }
  .sieve h1 { align-self: end; }
  .sieve .copy { align-self: start; }
  .sieve :global(.example) { grid-column: 2; grid-row: 1 / 3; }
  h1 {
    font-size:clamp(30px, 3.05vw, 48px);
    line-height:1.08;
    font-weight:650;
    letter-spacing:-.025em;
    text-wrap:balance;
    outline:none;
  }
  article p { max-width: 66ch; font-size:clamp(17px,1.34vw,21px); line-height:1.45; }
  article p + p { margin-top:.7em; }
  footer { border-top: 1px solid var(--hair); padding-block: 14px; }
  .progress { margin-right:auto; font-size:14px; }
  .progress strong { margin-right:12px; }
  nav { display:flex; gap:14px; background:linear-gradient(var(--channel), var(--channel)) center / calc(100% - 40px) 3px no-repeat; }
  nav button {
    background:var(--paper);
    padding:0;
    width:36px;
    height:36px;
    border:2px solid var(--channel);
    border-radius:50%;
    color:var(--ink);
    font:500 14px var(--font-code);
  }
  nav button:has(~ [aria-current]) { background:var(--ink); border-color:var(--ink); color:white; }
  nav button:hover, nav button[aria-current] { color:white; background:var(--act); border-color:var(--act); }
  nav button[aria-current] { outline:2px solid var(--act); outline-offset:2px; }
  nav button:focus-visible { outline:3px solid var(--ink); outline-offset:3px; }
  .next { background:var(--ink); color:white; min-width:125px; justify-content:space-between; }
  .next:hover:not(:disabled) { background:var(--act); border-color:var(--act); }
  @media (max-height:720px) and (min-width:861px) {
    .welcome { grid-template-rows: auto minmax(160px, 1fr) auto auto; }
    article { padding-block:14px; }
    article p { font-size:16px; }
    article p + p { margin-top:8px; }
    h1 { font-size:30px; }
    .sketch {width:200px;}
    footer {padding-block:10px;}
  }
  @media (max-width:860px) {
    .welcome { grid-template-rows:auto 28svh auto auto; }
    article, .sieve {grid-template-columns: minmax(0,1fr); gap:16px;}
    .sieve :global(.example) {grid-column: auto; grid-row: auto;}
    .panorama img { object-position:65% 50%; }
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
    article { padding-block:18px; }
    article p {font-size:16px;}
  }
</style>

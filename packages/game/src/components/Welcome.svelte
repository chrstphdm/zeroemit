<script lang="ts">
  import type { Level } from "@zeroemit/levels";
  import { onMount } from "svelte";
  import { t, levelsCertified, routeNote, type Lang } from "../lib/i18n.js";
  import { levelsOfAct, PROLOGUE as scenes } from "../lib/levels.js";
  import type { SimClient } from "../lib/sim-client.js";
  import { illustrations } from "../lib/prologue.js";
  import Music from "./Music.svelte";
  import Language from "./Language.svelte";
  import Icon from "./Icon.svelte";
  import FirstTile from "./FirstTile.svelte";
  import ExampleFlow from "./ExampleFlow.svelte";

  let { lang, level, count, returning, persistent, sim, onlang, onenter, onfinish, onupdate }: {
    lang: Lang;
    level: Level;
    count: number;
    returning: boolean;
    persistent: boolean;
    sim: SimClient;
    onlang: (lang: Lang) => void;
    onenter: () => void;
    onfinish: () => void;
    onupdate: (() => void) | null;
  } = $props();

  const first = levelsOfAct(1)[0]?.level;
  const tile = first?.map.tiles[0];
  const beta = import.meta.env.VITE_PUBLIC_BETA === "1";
  let track: HTMLDivElement;
  let heading: HTMLHeadingElement;
  let position = $state(0);
  let current = $derived(Math.round(position));
  let last = $derived(current === scenes.length - 1);
  let atEnd = false;
  let lastMotion = 0;

  // Native scrolling drives both layers. Measure actual heights so a long
  // translation or larger text can extend a scene beyond the viewport.
  function readScroll() {
    if (!track.clientHeight) return;
    const top = track.scrollTop;
    const sections = track.children;
    for (let i = sections.length - 1; i >= 0; i--) {
      const scene = sections[i] as HTMLElement;
      if (top < scene.offsetTop && i > 0) continue;
      const distance = Math.max(0, top + track.clientHeight - scene.offsetTop - scene.offsetHeight);
      position = Math.min(sections.length - 1, i + distance / track.clientHeight);
      break;
    }
    atEnd = top + track.clientHeight >= track.scrollHeight - 1;
    lastMotion = performance.now();
  }

  onMount(() => {
    heading.focus({ preventScroll: true });
    const observer = new ResizeObserver(readScroll);
    observer.observe(track);
    for (const section of track.children) observer.observe(section);
    const root = track.parentElement!;
    root.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      root.removeEventListener("wheel", wheel);
    };
  });

  // One deliberate gesture per scene, including on high-resolution trackpads.
  // Leave native scrolling available inside a scene taller than the viewport.
  let previousWheel = -Infinity;
  let accumulated = 0;
  let moved = false;
  function wheel(e: WheelEvent) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    if (!e.cancelable) return;
    const now = performance.now();
    const down = e.deltaY > 0;
    const scene = track.children[current] as HTMLElement | undefined;
    if (!scene) return;
    const start = scene.offsetTop;
    const end = start + scene.offsetHeight - track.clientHeight;
    if (now - previousWheel > 180 || accumulated * e.deltaY < 0) {
      accumulated = 0;
      moved = false;
    }
    previousWheel = now;
    if (end > start && (down ? track.scrollTop < end - 1 : track.scrollTop > start + 1)) {
      moved = true;
      return;
    }
    e.preventDefault();
    if (moved) return;
    accumulated += e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? e.deltaY : e.deltaY * 40;
    if (Math.abs(accumulated) < 30) return;
    moved = true;
    if (down && atEnd) {
      if (now - lastMotion > 320) onfinish();
      return;
    }
    track.scrollTo({ top: down ? end + track.clientHeight : start - track.clientHeight });
  }

  function keys(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || e.target instanceof HTMLInputElement) return;
    const space = e.key === " " && !(e.target instanceof HTMLButtonElement);
    const down = e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown" || (space && !e.shiftKey);
    const up = e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp" || (space && e.shiftKey);
    if (!down && !up && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    if (down && atEnd && !e.repeat) return onfinish();
    const top = e.key === "Home" ? 0 : e.key === "End" ? track.scrollHeight :
      track.scrollTop + (down ? 1 : -1) * track.clientHeight;
    track.scrollTo({ top });
  }
</script>

<svelte:window onkeydown={keys} />
<main class="welcome" aria-labelledby="welcome-title">
  <div class="landscape" aria-hidden="true">
    {#each scenes as scene, i}
      {@const distance = i - position}
      <div class="panorama" data-scene={scene.id}
        style:--depth={Math.max(-1, Math.min(1, distance))}
        style:--blend={Math.max(0, 1 - Math.abs(distance))}
        class:active={current === i}>
        <img src={illustrations.get(scene.id)} alt="" fetchpriority={i === 0 ? "high" : "auto"} />
      </div>
    {/each}
  </div>
  <header class="mast">
    <h1 class="brand" id="welcome-title" tabindex="-1" bind:this={heading}>
      <svg viewBox="0 0 32 28" aria-hidden="true" shape-rendering="crispEdges">
        <path fill="#fff7df" d="M14 1h2v17H3v-2h2v-3h2v-3h3V7h2V4h2zM18 7h2v3h2v3h2v3h2v2h-8z"/>
        <path fill="#ffb356" d="M1 20h30v2h-3v2H6v-2H3v-1H1z"/>
        <path fill="#89d6ca" d="M0 26h8v2H0zm11 0h12v2H11zm15 0h6v2h-6z"/>
      </svg>
      Zero Emit{beta ? " · " + t(lang, "beta") : ""}
    </h1>
    {#if onupdate}
      <div class="update" role="status">
        {t(lang, "updateReady")}
        <button type="button" class="pill" onclick={onupdate}>{t(lang, "updateApply")}</button>
      </div>
    {/if}
    <Music {lang} />
    <Language {lang} {onlang} />
    <button class="direct" class:go={!last} class:concealed={last} type="button" onclick={onenter}>
      {t(lang, returning ? "welcomeResume" : "welcomeStart")}{returning ? " " + level.act + "." + level.order : ""}
      <Icon name="arrow" size={18} />
    </button>
  </header>
  <div class="journey" role="region" aria-label={t(lang, "prologue")}
    bind:this={track} onscroll={readScroll}>
    {#each scenes as scene, i}
      <article data-story={scene.id} class:active={current === i} aria-labelledby={"story-" + scene.id}>
        <div class="narration">
          <h2 id={"story-" + scene.id}>{scene.title[lang]}</h2>
          {#each scene.paragraphs as paragraph}
            <p>{paragraph[lang]}</p>
          {/each}
          {#if i === scenes.length - 1}
            <button type="button" class="launch" class:go={last} onclick={onfinish}>
              {t(lang, returning ? "welcomeResume" : "welcomeStart")} {level.act}.{level.order}
              <Icon name="arrow" size={20} />
            </button>
          {/if}
        </div>
        {#if scene.id === "sieve"}
          <div class="sample"><ExampleFlow {lang} {sim} /></div>
        {:else if scene.id === "tile" && first && tile && tile.pollutants.oil !== undefined}
          {@const route = routeNote(lang, first)}
          <figure>
            <FirstTile id={tile.tile} />
            <figcaption>
              <strong>{t(lang, "welcomeTile", { id: tile.tile })}</strong>
              <span>{t(lang, "welcomeOil", { n: tile.pollutants.oil })}</span>
              {#if route}<span>{route}</span>{/if}
            </figcaption>
          </figure>
        {/if}
      </article>
    {/each}
  </div>
  <footer>
    <div class="save">
      {#if count > 0}<strong>{levelsCertified(lang, count)}</strong>{/if}
      {#if !persistent || last}<span>{t(lang, persistent ? "welcomeSaved" : "storageOff")}</span>{/if}
    </div>
    <div class="cue">
      <svg width="20" height="28" viewBox="0 0 20 28" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <rect x="2" y="1" width="16" height="26" rx="8"/>
        <path d="M10 7v5" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
      {t(lang, last ? "scrollPlay" : "scrollStory")}
    </div>
  </footer>
</main>

<style>
  .welcome {
    --edge: clamp(32px, 5vw, 112px);
    --ivory: #fffaf0;
    height: 100dvh;
    isolation: isolate;
    position: relative;
    overflow: hidden;
    background: #101c25;
    color: var(--ivory);
  }
  .landscape, .panorama, .panorama::after, .journey { position: absolute; inset: 0; }
  .landscape { pointer-events: none; }
  .panorama { opacity:var(--blend); overflow: hidden; --side: 90deg; }
  .panorama img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: translateY(calc(var(--depth) * 5%)) scale(var(--zoom, 1.11));
  }
  .panorama::after {
    content: "";
    background: linear-gradient(var(--side), rgb(8 19 29 / .91), rgb(8 19 29 / .77) 42%, transparent 73%);
  }
  .panorama:is([data-scene="valley"], [data-scene="survey"], [data-scene="sieve"]) { --side: 270deg; }
  [data-scene="valley"] img { object-position: 0 42%; transform-origin: left center; }
  [data-scene="bank"] img { image-rendering: pixelated; object-position: 60% center; }
  [data-scene="survey"] img { object-position: 12% center; }
  [data-scene="factory"] img { object-position: right center; --zoom: 1.24; transform-origin: 84% center; }
  [data-scene="sieve"] img { object-position: left center; }
  [data-scene="workshop"] img { image-rendering: pixelated; object-position: left center; }
  [data-scene="tile"] img { object-position: 80% bottom; transform-origin: 53% 85%; --zoom: 1.38; }
  .mast, footer {
    position: absolute;
    z-index: 1;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 22px;
    pointer-events: none;
    padding-inline: var(--edge);
  }
  .mast {
    top: 0;
    padding-top: clamp(18px, 3.8vh, 48px);
    padding-bottom: 8vh;
    background: linear-gradient(#07131eeb, rgb(7 19 30 / .64) 42%, transparent);
  }
  .mast > :global(*) { pointer-events: auto; }
  .brand { display:flex; align-items:center; gap:12px; margin-right:auto; font-size:clamp(23px,2vw,34px); font-weight:650; letter-spacing:-.03em; outline:none; }
  .brand svg { width: 1.32em; }
  .update { display:flex; align-items:center; gap:12px; font-size:15px; }
  .update button { color:var(--ink); }
  button { cursor:pointer; }
  .direct, .launch {
    display:flex;
    align-items:center;
    justify-content:center;
    gap:12px;
    border-radius:var(--radius-pill);
    font-weight:600;
    font-size:16px;
  }
  .direct { background:rgb(8 19 29 / .5); border:1.5px solid var(--ivory); padding:8px 18px; }
  .concealed { visibility:hidden; }
  .direct:hover { background:var(--ivory); color:var(--ink); }
  .launch { background:var(--ivory); color:var(--ink); border:0; margin-top:1.2em; padding:12px 24px; font-size:18px; }
  .launch:hover { background:var(--t-sand); }
  .welcome :global(button:focus-visible) { outline:3px solid white; box-shadow:0 0 0 7px var(--ink); }
  .journey {
    overflow-y:auto;
    overscroll-behavior:contain;
    scroll-snap-type:y mandatory;
    scroll-behavior:smooth;
    scrollbar-width:thin;
    scrollbar-color:rgb(255 255 255 / .45) transparent;
  }
  article {
    min-height:100%;
    scroll-snap-align:start;
    scroll-snap-stop:always;
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    align-items:center;
    padding: max(86px, 13vh) var(--edge) max(68px, 10vh);
    gap:7vw;
  }
  [data-story="valley"] .narration, [data-story="survey"] .narration, [data-story="sieve"] .narration { grid-column:2; grid-row:1; }
  .narration { max-width: 62ch; font-size:clamp(18px,1.43vw,25px); line-height:1.5; text-shadow:0 1px 5px #07131e; text-wrap:pretty; }
  h2 { font-size:clamp(42px,4.35vw,84px); font-weight:650; letter-spacing:-.035em; line-height:1.04; text-wrap:balance; margin-bottom:.45em; }
  [data-story="valley"] h2 { font-size:clamp(52px,5.75vw,108px); }
  p + p { margin-top:.8em; }
  .sample, figure {
    color:var(--ink);
    background:var(--paper);
    padding:clamp(18px,2vw,36px);
    border-radius:var(--radius);
  }
  .sample { align-self:end; max-width:490px; }
  figure { width:min(33vw,52vh,520px); margin:0; justify-self:center; background:var(--ivory); }
  figcaption { display:grid; font-size:clamp(16px,1.2vw,22px); }
  figcaption strong { font:600 1.25em var(--font-code); }
  footer { bottom:0; justify-content:center; padding-bottom:4vh; padding-top:5vh; background:linear-gradient(transparent,#07131ef2); }
  .save { position:absolute; left:var(--edge); display:grid; font-size:14px; }
  .cue { display:flex; gap:12px; align-items:center; font-size:16px; font-weight:500; text-shadow:0 1px 4px #07131e; }
  @media (max-height:760px) {
    .narration { font-size:clamp(16px,1.55vw,19px); line-height:1.38; }
    h2 { font-size:clamp(34px,3.8vw,48px); }
    .mast { padding-top:16px; }
    footer { padding-bottom:18px; }
    .launch { font-size:16px; margin-top:16px; padding:8px 18px; }
  }
  @media (max-width:900px), (max-height:520px) {
    .welcome { --edge: 5vw; }
    .mast { gap:10px; flex-wrap:wrap; padding-block:12px 44px; }
    .brand { gap:6px; font-size:18px; }
    .direct { padding:6px 12px; font-size:14px; }
    .direct :global(svg), .brand svg { display:none; }
    .panorama::after { background:rgb(8 19 29 / .74); }
    article { display:flex; flex-direction:column; justify-content:center; padding-block:132px 110px; gap:24px; }
    .narration { font-size:17px; }
    h2, [data-story="valley"] h2 { font-size:38px; }
    .sample, figure { width:min(100%,440px); align-self:center; }
    footer { flex-direction:column; gap:4px; padding-bottom:12px; }
    .save { position:static; text-align:center; }
  }
  @media (prefers-reduced-motion: reduce) {
    .journey { scroll-behavior:auto; }
    .panorama img { transform:scale(var(--zoom,1.11)); }
    .panorama { opacity:0; }
    .panorama.active { opacity:1; }
  }
</style>

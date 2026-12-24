<script lang="ts">
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import type { Level } from "@zeroemit/levels";
  import type { Lang } from "../lib/i18n.js";
  import jetty from "../art/jetty.png";
  import Rich from "./Rich.svelte";
  import Music from "./Music.svelte";
  import Icon from "./Icon.svelte";

  let { lang, level, opening, onenter }: {
    lang: Lang;
    level: Level;
    opening: string | undefined;
    onenter: () => void;
  } = $props();

  const message = {
    fr: "« Ton premier bateau tournait en rond, tu te souviens ? On a déplacé le mât d’un rien et il a filé sous le pont. Essaie, je reste avec toi. »",
    en: "“Remember how your first boat went round in circles? We moved the mast a tiny bit and off it sailed under the bridge. Give it a try. I’m right here.”",
  };
  const play = { fr: "À toi de jouer", en: "Your turn" };
  let button: HTMLButtonElement;
  onMount(() => button.focus({ preventScroll: true }));
</script>

<main class="departure" aria-labelledby="mission"
  out:fade={{ duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320 }}>
  <svg class="river" viewBox="72 0 360 164" preserveAspectRatio="xMidYMid slice" aria-hidden="true" shape-rendering="crispEdges">
    <image href={jetty} width="640" height="164" />
    <!-- The cork boat from the prologue, in the light below the central arch. -->
    <g transform="translate(331 85)">
      <g class="boat">
        <path fill="#123545" opacity=".7" d="M-5 30h43v2H-5zm9 3h26v1H4zm7 3h10v1H11z"/>
        <path fill="#ffe5ab" opacity=".8" d="M6 32h12v1H6zm14 1h7v1h-7zm-9 2h13v1H11zm4 3h5v1h-5z"/>
        <path fill="#57332a" d="M16 0h2v26h-2z"/>
        <path fill="#b63f27" d="M17 0h9v1h3v2h-4v1h-8z"/>
        <path fill="#ff8750" d="M17 0h7v1h-7z"/>
        <path fill="#76442d" d="M13 5h3v19H0v-4h2v-3h3v-3h2v-3h3V8h3zm5 4h3v3h2v3h3v3h3v3h2v3H18z"/>
        <path fill="#fff7df" d="M14 6h1v17H1v-2h2v-3h3v-3h2v-3h3V9h3zm5 4h1v3h2v3h3v3h3v3h2v1H19z"/>
        <path fill="#ebbb79" d="M13 12h2v11H5v-1h5v-2h2v-4h1zm6 4h1v4h2v2h3v1h-6z"/>
        <path fill="#472e29" d="M-2 25h37v2h-2v2h-3v2H4v-2H1v-2h-3z"/>
        <path fill="#ffba59" d="M0 26h33v1h-3v2H5v-1H2v-1H0z"/>
        <path fill="#b96736" d="M5 28h24v2H5zm4-2h2v1H9zm14 0h4v1h-4z"/>
        <path fill="#d0fff0" d="M-13 29h9v1h-9zm7 2H6v1H-6zm33-1h9v1h-9zm11 2h5v1h-5z"/>
      </g>
    </g>
  </svg>

  <div class="departure-sound"><Music {lang} /></div>
  <div class="sendoff">
    <h1 id="mission"><span>{level.act}.{level.order}</span> {level.title[lang]}</h1>
    {#if opening}<p class="opening"><Rich text={opening} /></p>{/if}
    <blockquote id="encouragement">
      <p>{message[lang]}</p>
      <footer>Rachel</footer>
    </blockquote>
    <button class="pill go play" type="button" bind:this={button} onclick={onenter}
      aria-describedby="mission encouragement">
      <Icon name="play" size={18} />
      {play[lang]}
    </button>
  </div>
</main>

<style>
  .departure {
    position: fixed;
    inset: 0;
    isolation: isolate;
    display: grid;
    align-items: center;
    overflow: auto;
    background: #101c25;
    color: #fffaf0;
  }
  .river, .departure::after {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    pointer-events: none;
  }
  .river { image-rendering: pixelated; }
  .departure::after {
    content: "";
    background: linear-gradient(90deg, #08131dec, #08131dd1 40%, transparent 72%);
  }
  .departure-sound { position:absolute; z-index:1; top:4vh; right:5vw; }
  .sendoff {
    margin: 12vh 0 12vh 7vw;
    width: min(49vw, 900px);
    text-shadow: 0 2px 6px #08131d;
  }
  h1 {
    font-size: clamp(42px, 4.65vw, 90px);
    line-height: 1.08;
    letter-spacing: -.035em;
    font-weight: 650;
    text-wrap: balance;
  }
  h1 span { color: #ffce89; font: 600 .72em var(--font-code); }
  .opening { margin-top: 18px; max-width: 52ch; font-size: clamp(16px, 1.33vw, 22px); line-height: 1.48; }
  .sendoff:has(.opening) { margin-block: 5vh; }
  blockquote {
    margin: 1em 0 1.2em;
    max-width: 39ch;
    font-size: clamp(20px, 1.65vw, 32px);
    line-height: 1.45;
    text-wrap: pretty;
  }
  footer { margin-top: .55em; font-weight: 600; }
  .play { height: 50px; padding-inline: 25px; font-size: 18px; }
  .play:focus-visible { outline: 3px solid white; outline-offset: 4px; }
  @media (prefers-reduced-motion: no-preference) {
    .river { animation: reveal .6s var(--ease-out); }
    .boat { animation: drift 3.2s steps(32); }
    .sendoff { animation: arrive .55s var(--ease-out); }
  }
  @keyframes reveal { from { opacity: .2; } }
  @keyframes arrive { from { opacity: .35; transform: translateY(12px); } }
  @keyframes drift {
    from { transform: translate(-32px, 4px); }
    30% { transform: translate(-22px, 1px); }
    60% { transform: translate(-12px, 3px); }
    to { transform: translate(0, 0); }
  }
  @media (max-width: 900px), (max-aspect-ratio: 4/3) {
    .sendoff { margin: 96px 7vw 48px; width: auto; }
    .departure::after { background: #08131dd1; }
  }
</style>

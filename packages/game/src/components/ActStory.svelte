<script lang="ts">
  import { onMount } from "svelte";
  import type { ActScreens, Lang } from "@zeroemit/levels";
  import { ACT_TITLES, t } from "../lib/i18n.js";
  import Icon from "./Icon.svelte";
  import Rich from "./Rich.svelte";
  import workshop from "../art/workshop.png";
  import jetty from "../art/jetty.png";
  import willow from "../art/willow.png";
  import racks from "../art/survey-racks.png";
  import dispatched from "../art/dispatched.png";
  import sieve from "../art/sieve.webp";
  import survey from "../art/survey.webp";
  import valley from "../art/valley.webp";

  let { screens, lang, part, epilogue, onclose }: {
    screens: ActScreens;
    lang: Lang;
    part: "opening" | "closing";
    epilogue: boolean;
    onclose: () => void;
  } = $props();

  const scenes: Record<number, [string, string]> = {
    1: [workshop, survey], 2: [jetty, racks], 3: [survey, valley],
    4: [dispatched, sieve], 5: [sieve, jetty], 8: [racks, willow],
  };
  const closing = $derived(part === "closing");
  const art = $derived(scenes[screens.act]?.[closing ? 1 : 0] ?? valley);
  let dialog: HTMLDialogElement;
  onMount(() => dialog.showModal());

  function dismiss() {
    // Restore focus before the next keystroke, not in the queued close event.
    dialog.close();
    onclose();
  }
</script>

<dialog bind:this={dialog} class="act-story" class:closing aria-labelledby="chapter" aria-describedby="passage" oncancel={(event) => { event.preventDefault(); dismiss(); }}>
  <img src={art} alt="" class:pixel={art.endsWith(".png")} />
  <div class="page">
    <h2 id="chapter">
      {#if epilogue && closing}
        {t(lang, "epilogue")}
      {:else}
        <span>{t(lang, closing ? "actEnd" : "act")} {screens.act}</span> · {ACT_TITLES[screens.act]?.[lang]}
      {/if}
    </h2>
    <p id="passage"><Rich text={screens[part][lang]} /></p>
    <footer>
      <button type="button" class="pill go" onclick={dismiss}>
        {t(lang, closing ? "backToGame" : "viewMission")} <Icon name="arrow" />
      </button>
    </footer>
  </div>
  <button class="dismiss" type="button" aria-label={t(lang, "close")} onclick={dismiss}><Icon name="cross" size={20} /></button>
</dialog>

<style>
  dialog {
    position: fixed;
    margin: auto;
    border: 0;
    width: min(640px, 90vw);
    padding: 0;
    max-height: calc(100dvh - 40px);
    border-radius: var(--radius);
    box-shadow: var(--shadow-pop);
    color: var(--ink);
    background: var(--paper);
  }
  dialog::backdrop { background: color-mix(in srgb, var(--ink) 66%, transparent); }
  img { display: block; width: 100%; height: clamp(100px, 21vh, 164px); object-fit: cover; }
  .pixel { image-rendering: pixelated; }
  .page { padding: clamp(20px, 3.5vh, 32px) 36px; }
  h2 { font-size: 24px; line-height: 1.16; text-wrap: balance; }
  h2 span { color: var(--act); }
  .closing h2 span { color: var(--treated-deep); }
  p { margin-block: 14px 22px; white-space: pre-line; font-size: 17px; line-height: 1.55; text-wrap: pretty; }
  footer { display: flex; justify-content: flex-end; }
  .dismiss {
    position: absolute;
    top: 12px;
    right: 12px;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    cursor: pointer;
    background: var(--paper);
    border: 1px solid var(--hair);
    color: var(--ink);
  }
  .dismiss:hover { background: var(--wash); }
  @media (max-height: 680px) {
    p { font-size: 15px; line-height: 1.5; margin-block: 12px 16px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    dialog[open] { animation: arrive .23s var(--ease-out); }
    @keyframes arrive { from { opacity: .6; transform: translateY(10px); } }
  }
</style>

<script lang="ts">
  import { music } from "../lib/music.svelte.js";
  import { themes } from "../lib/score-music.js";
  import { t, type Lang } from "../lib/i18n.js";

  let { lang, rail = false }: { lang: Lang; rail?: boolean } = $props();
  const title = $derived(themes.get(music.act)?.title[lang]);
  let toggle = $state<HTMLButtonElement>();
  let dismissed = $state(false);
</script>

{#if music.available}
  <div class="sound" role="group" aria-label={t(lang, "music")} class:inRail={rail} class:dismissed data-music
    onpointerenter={() => dismissed = false} onfocusin={() => dismissed = false}>
    <button type="button" bind:this={toggle} aria-label={t(lang, "music")} aria-pressed={!music.muted}
      onclick={() => music.change(!music.muted)}
      onkeydown={e => { if (e.key === "Escape") dismissed = true; }}>
      <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3Z"/>
        {#if music.muted}
          <path d="m16 10 5 5m0-5-5 5"/>
        {:else}
          <path d="M16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>
        {/if}
      </svg>
    </button>
    <div class="popover">
      <label>
        <strong>{title}</strong>
        <span>{t(lang, "volume")} · {music.muted ? 0 : music.volume} %</span>
        <input type="range" min="0" max="100" step="1" value={music.muted ? 0 : music.volume}
          aria-label={t(lang, "volume")} oninput={e => music.change(false, e.currentTarget.valueAsNumber)}
          onkeydown={e => { if (e.key === "Escape") { toggle?.focus(); dismissed = true; } }} />
      </label>
    </div>
  </div>
{/if}

<style>
  .sound { position:relative; z-index:3; color:white; }
  button {
    display:grid;
    place-items:center;
    width:40px;
    height:40px;
    border-radius:50%;
    cursor:pointer;
    background:rgb(8 19 29 / .6);
    border:1.5px solid currentColor;
  }
  .inRail { margin-top:auto; }
  .inRail button { background:none; border-color:transparent; }
  button:hover, button:focus-visible { color:var(--ink); background:var(--paper); }
  button:focus-visible { outline:3px solid white; outline-offset:3px; }
  .popover { position:absolute; top:100%; right:0; padding-top:8px; visibility:hidden; }
  .inRail .popover { inset:auto auto 100% 0; padding:0 0 8px; }
  .sound:not(.dismissed):is(:hover,:has(button:focus-visible),:has(input:focus)) .popover { visibility:visible; }
  label {
    display:grid;
    gap:4px;
    width:208px;
    color:var(--ink);
    background:var(--paper);
    border-radius:var(--radius);
    box-shadow:var(--shadow-pop);
    padding:12px 16px;
    font-size:15px;
  }
  span { font-size:14px; color:var(--ink2); }
  input { width:100%; margin:0; height:26px; accent-color:var(--act); cursor:pointer; }
</style>

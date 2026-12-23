<script lang="ts">
  import type { Level } from "@zeroemit/levels";
  import { onMount } from "svelte";
  import { t, levelsCertified, type Lang } from "../lib/i18n.js";
  import { levelsOfAct } from "../lib/levels.js";
  import Language from "./Language.svelte";
  import Icon from "./Icon.svelte";
  import FirstTile from "./FirstTile.svelte";

  let { lang, level, count, returning, persistent, onlang, onenter }: {
    lang: Lang;
    level: Level;
    count: number;
    returning: boolean;
    persistent: boolean;
    onlang: (lang: Lang) => void;
    onenter: () => void;
  } = $props();

  const first = levelsOfAct(1)[0]?.level.map;
  const tile = first?.tiles[0];
  let title: HTMLHeadingElement;
  onMount(() => title.focus({ preventScroll: true }));
</script>

<main class="welcome" aria-labelledby="welcome-title">
  <header>
    <div class="brand">Zero Emit</div>
    <Language {lang} {onlang} />
  </header>
  <div class="scene">
    <section>
      <h1 id="welcome-title" tabindex="-1" bind:this={title}>{t(lang, "welcomeTitle")}</h1>
      <p class="mission">{t(lang, "welcomeMission")}</p>
      <button class="pill go" type="button" onclick={onenter}>
        {t(lang, returning ? "welcomeResume" : "welcomeStart")}
        <span>{level.act}.{level.order}</span>
        <Icon name="arrow" size={18} />
      </button>
      {#if returning}
        <p class="destination">{level.title[lang]}</p>
      {/if}
    </section>
    {#if first && tile && tile.pollutants.oil !== undefined}
      <figure>
        <FirstTile id={tile.tile} />
        <figcaption>
          <strong>{t(lang, "welcomeTile", { id: tile.tile })}</strong>
          <span>{t(lang, "welcomeOil", { n: tile.pollutants.oil })}</span>
          <span>{t(lang, "thresholdMark", { n: first.threshold })}</span>
        </figcaption>
      </figure>
    {/if}
  </div>
  <footer>
    <span>{t(lang, persistent ? "welcomeSaved" : "storageOff")}</span>
    {#if count > 0}<strong>{levelsCertified(lang, count)}</strong>{/if}
  </footer>
</main>

<style>
  .welcome {
    min-height: 100svh;
    display: grid;
    grid-template-rows: auto 1fr auto;
    background: var(--paper);
    padding-inline: max(6vw, (100vw - 1300px) / 2);
    gap: clamp(24px, 5vh, 68px);
  }

  header, footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  header {
    border-bottom: 1px solid var(--hair);
    min-height: clamp(72px, 12vh, 108px);
  }

  .brand {
    font-size: 25px;
    font-weight: 700;
    line-height: 1.4;
    border-bottom: 3px solid var(--treated);
  }

  .scene {
    align-self: center;
    display: grid;
    align-items: center;
    grid-template-columns: 1fr 1fr;
    gap: 4vw;
  }

  h1 {
    font-size: clamp(40px, 4.55vw, 70px);
    line-height: 1.03;
    font-weight: 650;
    letter-spacing: -0.035em;
    text-wrap: balance;
    outline: none;
  }

  .mission {
    max-width: 44ch;
    margin: 24px 0 30px;
    font-size: clamp(18px, 1.5vw, 22px);
    color: var(--ink2);
    line-height: 1.55;
  }

  .go {
    font-size: 18px;
    height: 52px;
    padding-inline: 24px;
    gap: 12px;
  }

  .go span, figcaption strong {
    font: 600 16px var(--font-code);
  }

  .destination {
    color: var(--ink2);
    margin-top: 10px;
    font-size: 16px;
  }

  figure {
    margin: 0;
    display: grid;
    justify-items: center;
    gap: 10px;
  }

  figcaption {
    display: flex;
    align-items: baseline;
    gap: 2px 14px;
    flex-wrap: wrap;
    justify-content: center;
    font-size: 16px;
  }

  figcaption strong { color: var(--act); }
  figcaption span:last-child, footer { color: var(--ink2); }

  footer {
    border-top: 1px solid var(--hair);
    padding-block: 18px;
    font-size: 14px;
  }

  @media (max-width: 840px) {
    .scene { grid-template-columns: 1fr; gap: 22px; }
    h1 { font-size: clamp(36px, 7vw, 54px); }
    .mission { margin: 14px 0 20px; }
    header { min-height: 70px; }
    figure { width: min(100%, 380px); justify-self: center; }
    figcaption { font-size: 14px; }
  }
</style>

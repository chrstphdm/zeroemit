<script lang="ts">
  import type { ActScreens, Lang } from "@zeroemit/levels";
  import { ACT_SCALES, ACT_TITLES, t } from "../lib/i18n.js";
  import Rich from "./Rich.svelte";

  let { screens, lang, part, epilogue = false, open = $bindable(false) }: {
    screens: ActScreens;
    lang: Lang;
    part: "opening" | "closing";
    epilogue?: boolean;
    open?: boolean;
  } = $props();
</script>

<details class="act-story" class:closing={part === "closing"} bind:open>
  <summary>
    {#if epilogue}
      <span>{t(lang, "epilogue")}</span>
    {:else}
      <span>{t(lang, part === "opening" ? "act" : "actEnd")} {screens.act} · {ACT_SCALES[screens.act]?.[lang]}</span>
    {/if}
    <span class="action">{t(lang, open ? "skipStory" : "rereadStory")}</span>
  </summary>
  {#if part === "opening"}
    <h2>{ACT_TITLES[screens.act]?.[lang]}</h2>
  {/if}
  <p><Rich text={screens[part][lang]} /></p>
</details>

<style>
  .act-story {
    padding: 0 20px;
    color: var(--act);
  }

  .closing {
    color: var(--treated-deep);
  }

  :global(.success) .closing {
    padding: 0;
    border-top: 1px solid currentColor;
  }

  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 46px;
    list-style: none;
    cursor: pointer;
    font-weight: 600;
    font-size: 14px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  .action {
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  h2 {
    color: var(--ink);
    font-size: 24px;
    line-height: 1.15;
    margin-bottom: 8px;
  }

  p {
    color: var(--ink);
    font-size: 15px;
    line-height: 1.55;
    padding-bottom: 16px;
    max-width: 62ch;
    white-space: pre-line;
  }

  :global(.success) .closing p {
    padding-bottom: 4px;
  }
</style>

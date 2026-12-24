<script lang="ts" module>
  export type Pane = "mission" | "results" | "plot" | "help";
  const panes = ["mission", "results", "plot", "help"] as const;
  const labels = { mission: "missionTab", results: "resultsTab", plot: "plotTab", help: "helpTab" } as const;
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { t, type Lang } from "../lib/i18n.js";

  interface Props {
    lang: Lang;
    active: Pane;
    visible: boolean;
    mission: Snippet;
    results: Snippet;
    plot: Snippet;
    help: Snippet;
  }

  let { lang, active = $bindable(), visible, mission, results, plot, help }: Props = $props();
  const content = $derived({ mission, results, plot, help });
  let tabs: HTMLDivElement;
  let panels: HTMLDivElement;

  function navigate(event: KeyboardEvent, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % panes.length; break;
      case "ArrowLeft": next = (index + panes.length - 1) % panes.length; break;
      case "Home": next = 0; break;
      case "End": next = panes.length - 1; break;
      default: return;
    }
    event.preventDefault();
    active = panes[next]!;
    tabs.querySelector<HTMLButtonElement>("#tab-" + active)?.focus();
  }

  export function show(pane: Pane, focus = false) {
    active = pane;
    panels.querySelector<HTMLElement>("#pane-" + pane)?.scrollTo(0, 0);
    if (focus) tabs.querySelector<HTMLButtonElement>("#tab-" + pane)?.focus();
  }
</script>

<aside id="mission" hidden={!visible} aria-label={t(lang, "missionPanel")}>
  <div class="tabs" role="tablist" aria-label={t(lang, "missionPanel")} bind:this={tabs}>
    {#each panes as pane, i}
      <button type="button" role="tab" id="tab-{pane}" aria-controls="pane-{pane}" aria-selected={active === pane}
        tabindex={active === pane ? 0 : -1} onclick={() => active = pane} onkeydown={e => navigate(e, i)}>
        {t(lang, labels[pane])}
      </button>
    {/each}
  </div>
  <div class="panes" bind:this={panels}>
    {#each panes as pane}
      <div class="side" role="tabpanel" id="pane-{pane}" aria-labelledby="tab-{pane}" tabindex="0" hidden={active !== pane}>
        {@render content[pane]()}
      </div>
    {/each}
  </div>
</aside>

<style>
  aside {
    display: grid;
    grid-template-rows: 44px minmax(0, 1fr);
    min-height: 0;
    min-width: 0;
    background: var(--paper);
  }
  [hidden] { display: none; }
  .tabs {
    display: grid;
    grid-template-columns: 1fr 1.15fr 1fr .8fr;
    background: var(--wash);
    box-shadow: inset 0 -1px var(--hair);
  }
  button {
    border: 0;
    border-right: 1px solid var(--hair2);
    background: transparent;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
    cursor: pointer;
  }
  button:hover { background: var(--ground); color: var(--ink); }
  button[aria-selected="true"] {
    box-shadow: inset 0 3px var(--act);
    color: var(--act);
    font-weight: 600;
    background: var(--paper);
  }
  button:focus-visible, .side:focus-visible { outline-offset: -3px; }
  .panes { min-height: 0; min-width: 0; }
  .side {
    position: relative;
    height: 100%;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-color: var(--mute) transparent;
    scrollbar-width: thin;
    overflow-wrap: anywhere;
  }
  .side > :global(* + *) { border-top: 1px solid var(--hair); }
</style>

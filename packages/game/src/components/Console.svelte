<script lang="ts">
  import type { Diagnostic, RunResult } from "@zeroemit/sim";
  import type { ConsoleProjection } from "../lib/console-replay.js";
  import { describeOutput, type ReferenceResolver } from "../lib/console-output.js";
  import { misplacedViewArrow } from "../lib/editor-diagnostics.js";
  import { t, type Lang } from "../lib/i18n.js";
  import type { RunOutcome } from "../lib/sim-client.js";
  import { RUN_TIMEOUT_S } from "../lib/sim-client.js";
  import { channelHint } from "../lib/channel-diagnostics.js";
  import { emptyOutputHint } from "../lib/empty-output.js";
  import { runHint } from "../lib/run-guidance.js";
  import { tick } from "svelte";
  import Icon from "./Icon.svelte";
  import Rich from "./Rich.svelte";

  interface Props {
    outcome: RunOutcome | null;
    practiceNote?: string | null;
    filename: string;
    source: string;
    running: boolean;
    stale: boolean;
    lang: Lang;
    resolveReferences: ReferenceResolver;
    /** Opaque references named by the line under the pointer or the focus. */
    onlight: (references: ReadonlySet<string>) => void;
    ongoto: (line: number, column: number) => void;
    /** The line the Flow band's `view` is printing now (stdout rank). */
    flash?: number | null;
    projection?: ConsoleProjection | null;
    /** The console is at its tallest; the header button brings it back to the default height. */
    tall?: boolean;
    ontoggleheight?: (() => void) | undefined;
  }

  let { outcome, source, practiceNote = null, filename, running, stale, lang, resolveReferences, onlight, ongoto, flash = null, projection = null, tall = false, ontoggleheight }: Props = $props();

  let out = $state<HTMLElement | null>(null);
  /** After a run, bring the first error into view: a short console must not hide it. */
  $effect(() => {
    if (outcome === null || running) return;
    // A long runtime message can fill the short console. Its location link
    // immediately precedes the recovery hint, including on a replay.
    const hint = result?.error && runHint(result.error, source);
    const showHint = result?.error?.kind === "unsupported" || hint === "pathInsteadOfTuple" || hint === "taskInputFile" || hint === "taskOutputFile";
    if (showHint && projection?.errorVisible === false) return;
    const target = showHint ? ".err + .explain" : ".err";
    void tick().then(() => {
      out?.querySelector(target)?.scrollIntoView({ block: "nearest" });
      // Keep the link and the beginning of a long hint together on short screens.
      if (showHint) out?.querySelector(".err .where")?.scrollIntoView({ block: "nearest" });
    });
  });
  /** The line `view` is printing in the Flow band stays in view. */
  $effect(() => {
    if (flash === null) return;
    const index = flash;
    void tick().then(() => out?.querySelectorAll(".lines > li")[index]?.scrollIntoView({ block: "nearest" }));
  });

  $effect(() => {
    if (practiceNote) void tick().then(() => out?.querySelector(".practice")?.scrollIntoView({ block: "nearest" }));
  });

  const EMPTY: ReadonlySet<string> = new Set();
  const result = $derived<RunResult | null>(outcome?.kind === "done" ? outcome.result : null);
  // The attempt ID is not a Nextflow task index. Name only the failed process.
  const failedProcess = $derived(result?.error?.kind === "simulation"
    ? result.taskSchedules?.flatMap(s => s.events).filter(e => e.phase === "error").at(-1)?.process
    : undefined);
  const errors = $derived<Diagnostic[]>(result?.diagnostics.filter((d) => d.severity === "error") ?? []);
  const lines = $derived(describeOutput((result?.stdout ?? []).slice(0, projection?.count ?? result?.stdout.length ?? 0), resolveReferences));
</script>

<section class="console" id="console" aria-labelledby="console-title" aria-busy={running}>
  <div class="bar">
    <h2 id="console-title">{t(lang, stale ? "previousConsole" : "console")}</h2>
    {#if ontoggleheight}
      <button type="button" class="size" onclick={ontoggleheight} aria-label={t(lang, tall ? "consoleSmaller" : "consoleTaller")} title={t(lang, tall ? "consoleSmaller" : "consoleTaller")}>
        <Icon name={tall ? "shrink" : "expand"} size={14} />
      </button>
    {/if}
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="out" bind:this={out} tabindex="0" role="region" aria-labelledby="console-title">
    {#if outcome === null}
      <p class="hint">{t(lang, "consoleEmpty")}</p>
    {:else if outcome.kind === "timeout"}
      <p class="err">{t(lang, "timeout", { s: RUN_TIMEOUT_S })}</p>
    {:else if outcome.kind === "crash"}
      <p class="err">{t(lang, "crash", { msg: outcome.message })}</p>
    {:else}
      {#key outcome}
        <ol class="lines">
          {#each lines as line, i (i)}
            {#if line.references.length > 0}
              <!-- Focusable so that the keyboard, like the pointer, highlights the references a line names. -->
              <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
              <li
                class="line named"
                class:flash={flash === i}
                style:--i={Math.min(i, 30)}
                tabindex="0"
                onpointerenter={() => onlight(new Set(line.references))}
                onpointerleave={() => onlight(EMPTY)}
                onfocus={() => onlight(new Set(line.references))}
                onblur={() => onlight(EMPTY)}
              >{line.text}</li>
            {:else}
              <li class="line" class:flash={flash === i} style:--i={Math.min(i, 30)}>{line.text}</li>
            {/if}
          {/each}
        </ol>
        {#if practiceNote}
          <p class="explain practice" role="status"><strong>{t(lang, "practiceNote")}</strong> <Rich text={practiceNote} /></p>
        {/if}
        {#each errors as d (d)}
          <p class="err">
            <button type="button" class="where" onclick={() => ongoto(d.line, d.column)}>{filename}:{d.line}:{d.column}</button>
            {d.message}
          </p>
        {/each}
        {#if errors.length > 0}
          <p class="explain"><Rich text={t(lang, errors.some(d => misplacedViewArrow(source, d)) ? "viewClosure" : "lintErrors")} /></p>
        {/if}
        {#if result?.error && (projection === null || projection.errorVisible)}
          <p class="err">
            {#if failedProcess}
              ERROR ~ Error executing process &gt; '{failedProcess}'<br />
              {result.error.message}
            {:else}
              ERROR ~ {result.error.message}
            {/if}
            {#if result.error.line > 0}
              <button type="button" class="where" onclick={() => result?.error && ongoto(result.error.line, result.error.column)}>{filename}:{result.error.line}:{result.error.column}</button>
            {/if}
          </p>
          <p class="explain"><Rich text={channelHint(result.error, lang) ?? t(lang, runHint(result.error, source), { line: result.error.line })} /></p>
        {/if}
        {#if projection?.pending}
          {#if lines.length === 0}<p class="hint">{t(lang, "consolePending")}</p>{/if}
        {:else if projection?.partial}
          <p class="hint">{t(lang, "consolePartial")}</p>
          <details><summary>{t(lang, "consoleFull")}</summary><pre>{result?.stdout.join("\n")}</pre>{#if result?.error}<p class="err">{result.error.message}</p>{/if}</details>
        {:else if lines.length === 0 && errors.length === 0 && !result?.error}
          {@const hint = result && emptyOutputHint(result, lang)}
          {#if hint}
            <p class="explain" role="status"><Rich text={hint} /></p>
          {:else}
            <p class="hint">{t(lang, "consoleNothing")}</p>
          {/if}
        {/if}
      {/key}
    {/if}
  </div>
</section>

<style>
  /* A terminal panel: dark, mono, light text; the act hue still marks the lit line. */
  .console {
    --line-wash: color-mix(in oklab, var(--act) 34%, var(--term-bg));
    --line-ring: color-mix(in oklab, var(--act) 45%, white);
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--term-bg);
    color: var(--term-ink);
    color-scheme: dark;
    scrollbar-color: var(--term-grip) transparent;
  }

  .console :focus-visible {
    outline-color: var(--line-ring);
  }

  .console ::selection {
    background: var(--line-wash);
    color: var(--term-ink);
  }

  .bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 12px 2px 20px;
  }

  .size {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: none;
    color: var(--term-mute);
    cursor: pointer;
  }

  .size:hover {
    background: var(--term-edge);
    color: var(--term-ink);
  }

  h2 {
    padding: 4px 0 2px;
    font-size: 13px;
    font-weight: 600;
    color: var(--term-mute);
  }

  .out {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 2px 20px 14px;
    font: 13px/22px var(--font-code);
    overflow-wrap: anywhere;
  }

  .out:focus-visible {
    outline-offset: -3px;
  }

  .hint {
    font-family: var(--font-ui);
    font-size: 14px;
    color: var(--term-mute);
  }

  .line {
    padding: 0 8px;
    margin: 0 -8px;
    border-radius: 4px;
    white-space: pre-wrap;
    animation: settle 0.42s var(--ease-out) backwards;
    animation-delay: calc(var(--i) * 28ms);
  }

  .line.named {
    cursor: default;
  }

  .line.named:hover,
  .line.named:focus-visible {
    background: var(--line-wash);
  }

  .line.named:focus-visible {
    outline-offset: 0;
  }

  /* The line `view` is printing in the Flow band. */
  .line.flash {
    background: var(--line-wash);
    box-shadow: inset 0 0 0 1.5px var(--line-ring);
  }

  @keyframes settle {
    from {
      opacity: 0;
      transform: translateY(5px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .line {
      animation: none;
    }
  }

  .err {
    font-variant-ligatures: none;
    font-feature-settings: "liga" 0, "calt" 0;
    margin-top: 6px;
    color: var(--term-fault);
    white-space: pre-wrap;
  }

  .where {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--term-fault);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }

  .explain :global(code) {
    font-size: 0.9em;
  }

  .explain {
    margin-top: 4px;
    font: 14px/1.5 var(--font-ui);
    color: var(--term-mute);
    max-width: 72ch;
  }

  details summary {
    font-family: var(--font-ui);
    font-size: 14px;
    color: var(--term-mute);
    cursor: pointer;
  }

  pre {
    margin: 6px 0 0;
    font: inherit;
    white-space: pre-wrap;
  }
</style>

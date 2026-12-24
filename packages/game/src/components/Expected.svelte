<script lang="ts">
  /**
   * The lines the level expects (its `stdout` and `view` checks), at the top of
   * the mission panel: before a run, what to get; after it, each line right or
   * wrong, with what was got in its place and the first character that
   * differs underlined (docs/12-ecran-de-jeu.md, section 3).
   */
  import type { RunResult } from "@zeroemit/sim";
  import { lineFeedback } from "../lib/line-feedback.js";
  import type { Check } from "@zeroemit/levels";
  import { firstDiff, type CheckResult, type LineMark } from "../lib/checks.js";
  import { t, type Lang, type UiKey } from "../lib/i18n.js";
  import Icon from "./Icon.svelte";
  import Rich from "./Rich.svelte";

  interface Props {
    checks: readonly Check[];
    /** Null before the first run of this level. */
    results: CheckResult[] | null;
    lang: Lang;
    pending: boolean;
    waiting: boolean;
    run: RunResult | null;
  }

  let { checks, results, lang, pending, waiting, run }: Props = $props();

  type Group = { source: UiKey; want: readonly string[]; result: Extract<CheckResult, { kind: "lines" }> | null };

  const groups = $derived(
    checks.flatMap((check, i): Group[] => {
      const r = results?.[i];
      const result = r?.kind !== "lines" ? null : run
        ? lineFeedback(r, r.source === "view" ? run.viewLines : run.stdout)
        : r;
      if ("stdout" in check) return [{ source: check.stdout.unordered === true ? "expectedStdoutAny" : "expectedStdout", want: check.stdout.lines, result }];
      if ("view" in check) return [{ source: check.view.unordered === true ? "expectedViewAny" : "expectedView", want: check.view.lines, result }];
      return [];
    }),
  );

  const ran = $derived(groups.some((g) => g.result !== null));
  const right = $derived(groups.reduce((n, g) => n + (g.result?.lines.filter((l) => l.ok).length ?? 0), 0));
  const all = $derived(groups.reduce((n, g) => n + g.want.length, 0));
  const allRight = $derived(ran && groups.every((g) => g.result?.ok === true));

  function rows(g: Group): LineMark[] {
    return g.result?.lines ?? g.want.map((want) => ({ want, ok: false, got: null }));
  }

  function split(want: string, got: string): { before: string; at: string; after: string } {
    const i = firstDiff(want, got);
    const at = i < got.length ? String.fromCodePoint(got.codePointAt(i) ?? 0) : "";
    return { before: got.slice(0, i), at, after: got.slice(i + at.length) };
  }
</script>

{#if groups.length > 0}
  <details class="expected" open>
    <summary class="head">
      <h2>{t(lang, "expected")}</h2>
      {#if ran}
        <span class="count" class:ok={allRight} class:ko={!allRight}>{t(lang, right === 1 ? "expectedOne" : "expectedCount", { ok: right, all })}</span>
      {:else}
        <span class="count">{t(lang, pending ? "replayPending" : waiting ? "unverified" : "checksPending")}</span>
      {/if}
    </summary>
    {#each groups as g, gi (gi)}
      <p class="source"><Rich text={t(lang, g.source)} /></p>
      <ol class="lines">
        {#each rows(g) as line, k (k)}
          {@const state = g.result === null ? "wait" : line.ok ? "ok" : "ko"}
          <li class={state}>
            <span class="mark">
              {#if state === "wait"}<Icon name="dot" size={14} />{:else if state === "ok"}<Icon name="check" size={14} />{:else}<Icon name="cross" size={14} />{/if}
            </span>
            {#if state !== "wait"}<span class="visually-hidden">{t(lang, state === "ok" ? "lineRight" : "lineWrong")}</span>{/if}
            <span class="want">{line.want}</span>
            {#if state === "ko"}
              <span class="got">
                <span class="label">{t(lang, "lineGot")}</span>
                {#if line.got === null}
                  <span class="missing">{t(lang, "lineMissing")}</span>
                {:else}
                  {@const s = split(line.want, line.got)}
                  <span class="text">{s.before}{#if s.at !== ""}<mark>{s.at}</mark>{:else}<mark class="short"><span class="visually-hidden">({t(lang, "lineShort")})</span></mark>{/if}{s.after}</span>
                {/if}
              </span>
            {/if}
          </li>
        {/each}
        {#if g.result !== null && g.result.extra > 0}
          <li class="extra">
            <span class="mark"><Icon name="cross" size={14} /></span>
            <span class="note">{g.result.extra === 1 ? t(lang, "extraOne") : t(lang, "extraMany", { n: g.result.extra })}</span>
          </li>
        {/if}
      </ol>
    {/each}
  </details>
{/if}

<style>
  .expected {
    padding: 0 20px;
  }

  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  details[open] { padding-bottom: 14px; }
  summary { cursor: pointer; list-style: none; padding-block: 12px; }
  summary::-webkit-details-marker { display: none; }
  summary:hover h2 { color: var(--act); }
  h2::before {
    content: "";
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-right: 10px;
    margin-bottom: 2px;
    border-right: 1.75px solid var(--ink2);
    border-bottom: 1.75px solid var(--ink2);
    transform: rotate(-45deg);
  }
  details[open] h2::before { transform: translateY(-2px) rotate(45deg); }
  h2 {
    font-size: 17px;
    font-weight: 600;
  }

  .count {
    font-size: 13px;
    color: var(--mute);
  }

  .count.ok {
    color: var(--treated-deep);
  }

  .count.ko {
    color: var(--fault);
  }

  .source {
    margin: 2px 0 8px;
    font-size: 13px;
    color: var(--ink2);
  }

  .source :global(code) {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--wash);
  }

  .lines {
    background: var(--wash);
    padding: 8px 10px;
    border-radius: 4px;
  }

  .lines li {
    display: grid;
    grid-template-columns: 14px minmax(0, 1fr);
    column-gap: 10px;
    font: 13px/22px var(--font-code);
  }

  .lines li + li {
    margin-top: 2px;
  }

  .mark {
    display: grid;
    place-items: center;
    height: 22px;
    color: var(--mute);
  }

  .ok .mark {
    color: var(--treated-deep);
  }

  .ko .mark,
  .extra .mark {
    color: var(--fault);
  }

  /* The wanted line is the target, never the mistake: it stays in ink. */
  .want,
  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    color: var(--ink);
  }

  /* A long got line wraps under itself, never under its label. */
  .got {
    grid-column: 2;
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 6px;
    align-items: baseline;
    margin-bottom: 4px;
  }

  .label,
  .missing,
  .note {
    font-family: var(--font-ui);
    font-size: 13px;
    color: var(--ink2);
  }

  .missing,
  .note {
    color: var(--fault);
  }

  .text {
    color: var(--ink2);
  }

  mark {
    color: var(--fault);
    background: var(--fault-wash);
    text-decoration: underline 2px var(--fault);
    text-underline-offset: 3px;
    border-radius: 2px;
  }

  /* The line stops short: a gap where the missing characters should start. */
  mark.short {
    display: inline-block;
    width: 1ch;
    height: 1em;
    vertical-align: -0.15em;
    border-bottom: 2px solid var(--fault);
    border-radius: 0;
  }
</style>

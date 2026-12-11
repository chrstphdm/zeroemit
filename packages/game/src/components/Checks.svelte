<script lang="ts">
  import type { Check } from "@zeroemit/levels";
  import type { CheckResult } from "../lib/checks.js";
  import { t, type Lang } from "../lib/i18n.js";
  import Icon from "./Icon.svelte";
  import Rich from "./Rich.svelte";

  interface Props {
    checks: readonly Check[];
    /** Null before the first run of this level. */
    results: CheckResult[] | null;
    lang: Lang;
  }

  let { checks, results, lang }: Props = $props();

  function title(check: Check): string {
    if ("stdout" in check) return t(lang, check.stdout.unordered === true ? "checkStdoutAny" : "checkStdout");
    if ("view" in check) return t(lang, check.view.unordered === true ? "checkViewAny" : "checkView");
    if ("uses_operator" in check) return t(lang, "checkUses", { op: check.uses_operator });
    if ("not_uses" in check) return t(lang, "checkNotUses", { op: check.not_uses });
    if ("exit" in check) return t(lang, check.exit === "success" ? "checkExitSuccess" : "checkExitError");
    return t(lang, "checkUnsupported");
  }

  function expected(check: Check): string[] {
    if ("stdout" in check) return check.stdout.lines;
    if ("view" in check) return check.view.lines;
    return [];
  }
</script>

<section class="checks" aria-labelledby="checks-title">
  <h2 id="checks-title">{t(lang, "checks")}</h2>
  <ol>
    {#each checks as check, i (i)}
      {@const r = results?.[i] ?? null}
      <li class="check" class:ok={r?.ok === true} class:ko={r !== null && !r.ok}>
        <p class="title">
          <span class="mark">
            {#if r === null}<Icon name="dot" />{:else if r.ok}<Icon name="check" />{:else}<Icon name="cross" />{/if}
          </span>
          <span><Rich text={title(check)} /></span>
          <span class="state">{r === null ? t(lang, "checksPending") : r.ok ? t(lang, "passed") : t(lang, "failed")}</span>
        </p>
        {#if r?.kind === "lines"}
          <ol class="want">
            {#each r.lines as line, k (k)}
              <li class:miss={!line.ok}>
                <span class="m" aria-hidden="true">{line.ok ? "=" : "≠"}</span>
                <span class="w">{line.want}</span>
                {#if !line.ok}
                  {#if line.got === null}
                    <span class="got">{t(lang, "lineMissing")}</span>
                  {:else}
                    <span class="m" aria-hidden="true"></span>
                    <span class="printed"><span class="label">{t(lang, "linePrinted")}</span> {line.got}</span>
                  {/if}
                {/if}
              </li>
            {/each}
            {#if r.extra > 0}<li class="miss extra"><span class="got">{t(lang, "extraLines", { n: r.extra })}</span></li>{/if}
          </ol>
        {:else if r === null && expected(check).length > 0}
          <ol class="want">
            {#each expected(check) as line, k (k)}
              <li><span class="m" aria-hidden="true">·</span><span class="w">{line}</span></li>
            {/each}
          </ol>
        {/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  .checks {
    padding: 14px 20px 18px;
  }

  h2 {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 8px;
  }

  .check + .check {
    margin-top: 12px;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
  }

  .title :global(code) {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--wash);
  }

  .mark {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 1.5px solid var(--hair);
    color: var(--mute);
    flex: none;
  }

  .ok .mark {
    background: var(--treated);
    border-color: var(--treated);
    color: #fff;
  }

  .ko .mark {
    background: var(--fault-wash);
    border-color: var(--fault);
    color: var(--fault);
  }

  .state {
    margin-left: auto;
    font-size: 13px;
    color: var(--mute);
  }

  .ok .state {
    color: var(--treated-deep);
  }

  .ko .state {
    color: var(--fault);
  }

  .want {
    margin: 8px 0 0 30px;
    font: 13px/21px var(--font-code);
    color: var(--ink2);
  }

  .want li {
    display: grid;
    grid-template-columns: 1ch minmax(0, max-content) minmax(max-content, 1fr);
    column-gap: 10px;
    align-items: baseline;
  }

  .w,
  .printed {
    overflow-wrap: anywhere;
  }

  /* Column 2 only: spanning into column 3, whose minimum is max-content,
     would hand it the whole printed line and squeeze the wanted one to 0. */
  .printed {
    grid-column: 2;
    color: var(--ink);
  }

  .label {
    font-family: var(--font-ui);
    color: var(--ink2);
  }

  .m {
    width: 1ch;
    color: var(--mute);
  }

  .miss .m,
  .miss .w {
    color: var(--fault);
  }

  .got {
    font-family: var(--font-ui);
    font-size: 13px;
    color: var(--ink2);
  }

  .extra .got {
    grid-column: 2 / -1;
    color: var(--fault);
  }
</style>

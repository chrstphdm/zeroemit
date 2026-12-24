<script lang="ts">
  import { launchArgs, type Check } from "@zeroemit/levels";
  import type { CheckResult } from "../lib/checks.js";
  import { t, type Lang } from "../lib/i18n.js";
  import Icon from "./Icon.svelte";
  import Rich from "./Rich.svelte";

  interface Props {
    checks: readonly Check[];
    /** Null before the first run of this level. */
    results: CheckResult[] | null;
    lang: Lang;
    pending: boolean;
  }

  let { checks, results, lang, pending }: Props = $props();

  // On the second encounter the player chooses how to match the two CSV files.
  const chooseMatch = $derived(checks.some(c => "practice" in c &&
    (c.practice.id === "fork-survey" || c.practice.id === "bridge-evidence")));

  function title(check: Check, satisfied: boolean): string {
    if ("practice" in check) return check.practice[lang];
    if ("launch_view" in check) {
      const { launch, extra_tile } = check.launch_view;
      const title = launch
        ? t(lang, "checkLaunchView", { options: launchArgs(launch).join(" ") })
        : t(lang, "checkDefaultView");
      return extra_tile ? t(lang, "checkExtraTile", { title, tile: extra_tile.tile }) : title;
    }
    if ("queue_window" in check) {
      const rule = check.queue_window;
      const args = { count: rule.completed, limit: rule.max_in_flight, seconds: rule.deadline_ms / 1000 };
      return rule.max_cpu_ms === undefined ? t(lang, "queueWindow", args)
        : t(lang, "queueBudget", { ...args, budget: rule.max_cpu_ms / 1000 });
    }
    if ("task_retry" in check) return t(lang, "taskRetry", { name: check.task_retry.process });
    if ("task_request" in check) return t(lang, "taskRequest", { name: check.task_request.process });
    if ("task_link" in check) return t(lang,"checkTaskLink",{from:check.task_link.from,to:check.task_link.to,n:check.task_link.count});
    if ("treatment_budget" in check) return t(lang,check.treatment_budget.zero_emit ? "checkZeroEmit" : "checkTreatmentBudget",{cost:check.treatment_budget.max_cost,n:check.treatment_budget.max_remaining});
    if ("shared_resource" in check) return t(lang,"checkSharedResource",{n:check.shared_resource.count});
    if ("task_resources" in check) return t(lang,"checkTaskResources",{n:check.task_resources.count});
    if ("task_concurrency" in check) return t(lang, "checkTaskConcurrency", {name:check.task_concurrency.process, n:check.task_concurrency.max_forks});
    if ("task_outputs" in check) return t(lang, "checkTaskOutputs", { name: check.task_outputs.name, n: check.task_outputs.contents.length });
    if ("uses_operator" in check) {
      if (chooseMatch && !satisfied && check.uses_operator === "join") return t(lang, "checkMatchKey");
      return t(lang, "checkUses", { op: check.uses_operator });
    }
    if ("not_uses" in check) return t(lang, "checkNotUses", { op: check.not_uses });
    if ("exit" in check) return t(lang, check.exit === "success" ? "checkExitSuccess" : "checkExitError");
    return t(lang, "checkUnsupported");
  }

  /** The rules only: the expected lines have their own block (Expected.svelte). */
  const budget = $derived(checks.find(c => "queue_window" in c)?.queue_window);
  const usesResources = $derived(budget?.max_cpu_ms !== undefined || checks.some(c => "task_request" in c));
  const rules = $derived(checks.flatMap((check, i) => ("stdout" in check || "view" in check ? [] : [{ check, r: results?.[i] ?? null }])));
  const passed = $derived(rules.filter(rule => rule.r?.ok).length);
</script>

{#if rules.length > 0}
  <details class="checks" open>
    <summary class="summary">
      <h2>{t(lang, "checks")}</h2>
      <span class:ok={results && passed === rules.length} class:ko={results && passed < rules.length}>
        {results ? t(lang, passed === 1 ? "oneCheckPassed" : "checkProgress", { ok: passed, all: rules.length }) : pending ? t(lang, "replayPending") : t(lang, rules.length === 1 ? "oneCriterion" : "criteria", { n: rules.length })}
      </span>
    </summary>
    <ol>
      {#each rules as { check, r }, i (i)}
        <li class="check" class:ok={r?.ok === true} class:ko={r !== null && !r.ok}>
          <p class="title">
            <span class="mark">
              {#if r === null}<Icon name="dot" />{:else if r.ok}<Icon name="check" />{:else}<Icon name="cross" />{/if}
            </span>
            <span><Rich text={title(check, r?.ok === true)} /></span>
            {#if r}<span class="state">{#if r?.kind === "task-retry"}{r.attempts}/2 · {/if}{#if r?.kind === "task-request"}{r.matched}/{r.total} · {/if}{#if r?.kind === "task-link"}{r.linked}/{r.expected} · {/if}{#if r?.kind === "shared-resource"}{r.prepared} → {r.applied} · {/if}{#if r?.kind === "task-resources"}{r.consumed}/{r.prepared} · {/if}{#if r?.kind === "task-concurrency"}{t(lang,"taskPeak",{n:r.peak})} · {r.completed} {t(lang,"taskCompleted")} · {/if}{#if r?.kind === "task-outputs"}{r.matched}/{r.expected} · {/if}{t(lang, r.ok ? "passed" : "failed")}</span>{/if}
          </p>
          {#if r?.kind === "queue-window" && !r.ok && r.configured !== undefined && "queue_window" in check}
            {@const limit = check.queue_window.max_in_flight}
            {#if r.configured === null || r.configured === 0}
              <p class="state">{t(lang, "queueUncapped", { limit })}</p>
            {:else if r.configured > limit}
              <p class="state">{t(lang, "queueOversized", { n: r.configured, limit })}</p>
            {/if}
          {/if}
          {#if r?.kind === "treatment-budget"}
            <p class="state">{!r.valid ? t(lang,"unverifiableBudget") : t(lang,"budgetObserved",{cost:r.cost,covered:r.covered,total:r.total,remaining:r.remaining,residues:r.residues})}</p>
          {/if}
        </li>
      {/each}
      {#each results ?? [] as item}
        {#if item.kind === "profile"}
          <li class="check" class:ok={item.ok} class:ko={!item.ok}>
            <p class="title">
              <span class="mark"><Icon name={item.ok ? "check" : "cross"} /></span>
              <span>{t(lang, usesResources ? "profileResources" : "profileRule")}</span>
              <span class="state">{t(lang, item.ok ? "passed" : "failed")}</span>
            </p>
            {#if item.tasks}
              <p class="state">{t(lang, "queueResult", { tasks: item.tasks, peak: item.peak, seconds: item.seconds })}</p>
            {/if}
            {#if item.coreSeconds !== undefined}
              <p class="cost">{t(lang, "queueCost", { n: item.coreSeconds })}</p>
            {/if}
          </li>
        {/if}
      {/each}
    </ol>
  </details>
{/if}

<style>
  .checks {
    padding: 0 20px;
  }

  .summary {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font-size: 13px;
    color: var(--mute);
  }
  .summary .ok { color: var(--treated-deep); }
  .summary .ko { color: var(--fault); }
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
    color: var(--ink);
    font-size: 17px;
    font-weight: 600;
  }

  .check + .check {
    margin-top: 9px;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
  }

  .title span:nth-child(2) { min-width: 0; overflow-wrap: anywhere; }
  .title .state { flex: 0 0 auto; max-width: 35%; text-align: right; overflow-wrap: break-word; }
  .title :global(code) {
    overflow-wrap: anywhere;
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

  .cost {
    font-size: 13px;
    color: var(--ink);
    margin-bottom: 8px;
  }

  .ok .state {
    color: var(--treated-deep);
  }

  .ko .state {
    color: var(--fault);
  }
</style>

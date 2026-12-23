<script lang="ts">
  import { launchArgs, type Check } from "@zeroemit/levels";
  import type { CheckResult } from "../lib/checks.js";
  import { t, type Lang } from "../lib/i18n.js";
  import Icon from "./Icon.svelte";
  import QueueComparison from "./QueueComparison.svelte";
  import Rich from "./Rich.svelte";

  interface Props {
    checks: readonly Check[];
    /** Null before the first run of this level. */
    results: CheckResult[] | null;
    lang: Lang;
    compareProfiles: boolean;
  }

  let { checks, results, lang, compareProfiles }: Props = $props();

  function title(check: Check): string {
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
    if ("uses_operator" in check) return t(lang, "checkUses", { op: check.uses_operator });
    if ("not_uses" in check) return t(lang, "checkNotUses", { op: check.not_uses });
    if ("exit" in check) return t(lang, check.exit === "success" ? "checkExitSuccess" : "checkExitError");
    return t(lang, "checkUnsupported");
  }

  /** The rules only: the expected lines have their own block (Expected.svelte). */
  const budget = $derived(checks.find(c => "queue_window" in c)?.queue_window);
  const usesResources = $derived(budget?.max_cpu_ms !== undefined || checks.some(c => "task_request" in c));
  const rules = $derived(checks.flatMap((check, i) => ("stdout" in check || "view" in check ? [] : [{ check, r: results?.[i] ?? null }])));
</script>

{#if rules.length > 0}
  <section class="checks" aria-labelledby="checks-title">
    <h2 id="checks-title">{t(lang, "checks")}</h2>
    <ol>
      {#each rules as { check, r }, i (i)}
        <li class="check" class:ok={r?.ok === true} class:ko={r !== null && !r.ok}>
          <p class="title">
            <span class="mark">
              {#if r === null}<Icon name="dot" />{:else if r.ok}<Icon name="check" />{:else}<Icon name="cross" />{/if}
            </span>
            <span><Rich text={title(check)} /></span>
            <span class="state">{#if r?.kind === "task-retry"}{r.attempts}/2 · {/if}{#if r?.kind === "task-request"}{r.matched}/{r.total} · {/if}{#if r?.kind === "task-link"}{r.linked}/{r.expected} · {/if}{#if r?.kind === "shared-resource"}{r.prepared} → {r.applied} · {/if}{#if r?.kind === "task-resources"}{r.consumed}/{r.prepared} · {/if}{#if r?.kind === "task-concurrency"}{t(lang,"taskPeak",{n:r.peak})} · {r.completed} {t(lang,"taskCompleted")} · {/if}{#if r?.kind === "task-outputs"}{r.matched}/{r.expected} · {/if}{r === null ? t(lang, "checksPending") : r.ok ? t(lang, "passed") : t(lang, "failed")}</span>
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
              {#if compareProfiles && item.tasks === budget?.completed}
                <QueueComparison {lang} peak={item.peak} seconds={item.seconds} coreSeconds={item.coreSeconds} />
              {/if}
            {/if}
          </li>
        {/if}
      {/each}
    </ol>
  </section>
{/if}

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

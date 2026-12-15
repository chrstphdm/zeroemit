<script lang="ts">
  import type { TaskDiagnostic } from "@zeroemit/sim";
  import { t, type Lang } from "../lib/i18n.js";
  let { tasks, lang }: { tasks: readonly TaskDiagnostic[]; lang: Lang } = $props();
  const ordered = $derived([...tasks].sort((a,b)=>a.task-b.task));
</script>

<section class="work" aria-labelledby="work-title">
  <h2 id="work-title">{t(lang,"workTitle")}</h2>
  <p>{t(lang,"workExplanation")}</p>
  {#each ordered as task (task.task)}
    <details open={task.state==="error"}>
      <summary><code>{task.directory}/</code> · {task.process} · {t(lang,task.state==="success"?"workSuccess":task.state==="unsupported"?"workUnsupported":"workFailure")}</summary>
      <p>{t(lang,"workInput")} : <code>{task.input}</code></p>
      <p>{t(lang,"workStaged")} : <code>{task.staged.join(", ") || "—"}</code></p>
      {#each [{name:".command.sh",content:task.command},{name:".command.err",content:task.stderr},{name:".command.out",content:task.stdout},{name:".exitcode",content:task.exitCode===null?null:String(task.exitCode)}] as file (file.name)}
        <details open={task.state==="error"&&(file.name===".command.err"||file.name===".command.sh")}>
          <summary><code>{file.name}</code></summary>
          {#if file.content===null}<p>{t(lang,"workUnavailable")}</p>
          {:else if file.content===""}<p>{t(lang,"workEmpty")}</p>
          {:else}<pre>{file.content}</pre>{/if}
        </details>
      {/each}
      {#if task.message}<p class="error">{task.message}</p>{/if}
    </details>
  {/each}
</section>

<style>
 .work {padding: 12px 20px; font-size: 13px; overflow-wrap: anywhere;}
 h2 {font-size:14px;font-weight:600;margin-bottom:6px}
 p {margin:6px 0;color:var(--ink2)}
 details {margin:6px 0;padding:6px 8px;border:1px solid var(--line);border-radius:4px}
 summary {cursor:pointer}
 pre {white-space:pre-wrap;overflow-wrap:anywhere;max-height:14rem;overflow:auto;margin:6px 0;font:12px/1.5 var(--font-code)}
 .error {color:var(--fault)}
</style>

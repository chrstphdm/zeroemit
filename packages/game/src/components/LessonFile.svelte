<script lang="ts">
  import type { Lang } from "@zeroemit/levels";
  import { t } from "../lib/i18n.js";
  import { tableFor, type LessonFile } from "../lib/lesson-files.js";

  let { file, lang }: { file: LessonFile; lang: Lang } = $props();
  const data = $derived(tableFor(file));
  let raw = $state(false);
</script>

<header>
  <span>{t(lang, "readOnly")}{#if file.parts.length > 1} · {t(lang, "taskFiles", { n: file.parts.length })}{/if}</span>
  {#if data}
    <button class="pill quiet" type="button" onclick={() => raw = !raw}>{t(lang, raw ? "dataTable" : "rawText")}</button>
  {/if}
</header>
{#if data && !raw}
  <table aria-label={file.name}>
    <thead><tr>{#each data.columns as column}<th scope="col">{column}</th>{/each}</tr></thead>
    <tbody>
      {#each data.rows as row}
        <tr>{#each row as value}<td>{value}</td>{/each}</tr>
      {/each}
    </tbody>
  </table>
{:else}
  {#each file.parts as part}
    <p>{part.path}</p>
    <pre>{part.content}</pre>
  {/each}
{/if}

<style>
  header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; color: var(--ink2); font-weight: 600; }
  button { flex-shrink: 0; }
  table, pre, p { font: 14px/22px var(--font-code); }
  table { width: 100%; border-collapse: collapse; text-align: left; }
  th, td { padding: 5px 8px; border-bottom: 1px solid var(--hair); font-variant-numeric: tabular-nums; }
  th { color: var(--ink2); }
  td:first-child { font-weight: 600; }
  p { color: var(--ink2); overflow-wrap: anywhere; margin: 10px 0 4px; }
  pre { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>

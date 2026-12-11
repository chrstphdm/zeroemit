<script lang="ts" module>
  import type { Progress } from "@zeroemit/levels";

  /** What the chosen file turned out to be (ADR 0017: validated before any change). */
  export type ImportCheck = { ok: true; file: Progress; saved: string | null } | { ok: false; newer: boolean; detail: string };
</script>

<script lang="ts">
  import { certifiedCount } from "@zeroemit/levels";
  import { levelsCertified, t, type Lang } from "../lib/i18n.js";

  interface Props {
    lang: Lang;
    check: ImportCheck;
    here: Progress;
    onchoose: (how: "replace" | "merge") => void;
    onclose: () => void;
  }

  let { lang, check, here, onchoose, onclose }: Props = $props();
  let dialog = $state<HTMLDialogElement | null>(null);

  $effect(() => {
    dialog?.showModal();
  });

  /** Choose, then close: closing the dialog gives focus back to the Import button. */
  function choose(how: "replace" | "merge"): void {
    onchoose(how);
    dialog?.close();
  }

  function levels(n: number): string {
    return levelsCertified(lang, n);
  }

  function day(iso: string): string {
    return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
  }
</script>

<dialog bind:this={dialog} aria-labelledby="import-title" onclose={onclose}>
  {#if check.ok}
    <h2 id="import-title">{t(lang, "importTitle")}</h2>
    <dl>
      <dt>{t(lang, "importFromFile")}</dt>
      <dd>
        <span>{levels(certifiedCount(check.file))}</span>
        {#if check.saved !== null}<span class="when">{t(lang, "importSaved", { date: day(check.saved) })}</span>{/if}
      </dd>
      <dt>{t(lang, "importHere")}</dt>
      <dd><span>{levels(certifiedCount(here))}</span></dd>
    </dl>
    <p class="explain">{t(lang, "importExplain")}</p>
    <div class="actions">
      <button type="button" class="pill quiet" onclick={() => dialog?.close()}>{t(lang, "cancel")}</button>
      <button type="button" class="pill" onclick={() => choose("replace")}>{t(lang, "importReplace")}</button>
      <!-- svelte-ignore a11y_autofocus -->
      <button type="button" class="pill ink" autofocus onclick={() => choose("merge")}>{t(lang, "importMerge")}</button>
    </div>
  {:else}
    <h2 id="import-title">{t(lang, "importRefused")}</h2>
    <p class="explain">{t(lang, check.newer ? "importNewer" : "importInvalid")}</p>
    <p class="detail"><code>{check.detail}</code></p>
    <div class="actions">
      <!-- svelte-ignore a11y_autofocus -->
      <button type="button" class="pill" autofocus onclick={() => dialog?.close()}>{t(lang, "close")}</button>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    width: min(460px, calc(100vw - 48px));
    padding: 24px 24px 20px;
    border: 0;
    border-radius: var(--radius);
    background: var(--paper);
    color: var(--ink);
    box-shadow: var(--shadow-pop);
  }

  dialog::backdrop {
    background: rgb(27 35 48 / 0.32);
  }

  h2 {
    font-size: 20px;
    font-weight: 600;
    line-height: 1.25;
    text-wrap: balance;
  }

  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 16px;
    margin: 16px 0 0;
    padding: 12px 0;
    border-block: 1px solid var(--hair2);
    font-size: 14px;
  }

  dt {
    color: var(--mute);
  }

  dd {
    display: flex;
    flex-wrap: wrap;
    gap: 0 8px;
    margin: 0;
    font-weight: 500;
  }

  .when {
    font-weight: 400;
    color: var(--ink2);
  }

  .explain {
    margin-top: 14px;
    font-size: 14px;
    line-height: 1.55;
    color: var(--ink2);
    max-width: 60ch;
  }

  .detail {
    margin-top: 10px;
    font-size: 13px;
    color: var(--mute);
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 20px;
  }

  .actions .pill {
    height: 36px;
    font-size: 14px;
  }

  .actions .pill.quiet {
    border-color: transparent;
  }

  .pill.ink {
    background: var(--ink);
    color: #fff;
  }

  .pill.ink:hover {
    background: var(--ink2);
    border-color: var(--ink2);
  }
</style>

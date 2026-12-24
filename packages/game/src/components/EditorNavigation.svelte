<script lang="ts">
  import { tick } from "svelte";
  import { t, type Lang } from "../lib/i18n.js";
  import { definitionAt, definitions, lineStart, occurrences, readOnlyState, type Definition, type Span } from "../lib/editor-navigation.js";
  import type Editor from "./Editor.svelte";
  import Icon from "./Icon.svelte";

  type Script = ReturnType<typeof Editor>;
  type Checkpoint = NonNullable<ReturnType<Script["checkpoint"]>>;
  type Mode = "findText" | "findLine" | "findSymbol";
  let { editor, lang, files, supplied = $bindable(), suppliedLine = $bindable(), match = $bindable(), draft, enabled, mac, say }: {
    editor: Script | null; lang: Lang; files: Record<string, string>; supplied: string; suppliedLine: number; match: Span | undefined;
    draft: string; enabled: boolean; mac: boolean; say: (message: string) => void;
  } = $props();

  let mode = $state<Mode>("findText");
  let query = $state("");
  let index = $state(0);
  let bar = $state<HTMLDivElement>();
  let input = $state<HTMLInputElement>();
  let symbols = $state<HTMLSelectElement>();
  let start = $state.raw<Checkpoint>();
  let origin = $state.raw<Checkpoint>();
  let previousLine = 0;
  let previousMatch: Span | undefined;
  let previousTop = 0;
  const title = $derived(t(lang, "findInFile") + " (" + (mac ? "⌘" : "Ctrl") + "+F) · Ctrl+G · F12");
  const backLabel = $derived(t(lang, "findBack") + " (Alt+←)");
  const active = $derived(start && (supplied ? readOnlyState(files[supplied] ?? "") : start.state));
  const names = $derived(active && mode === "findSymbol" ? definitions(active, files, supplied) : []);
  const hits = $derived(active && mode === "findText" ? occurrences(active.doc.toString(), query) : []);
  const target = $derived(mode === "findLine" && active ? lineStart(active.doc, query) : hits[index]);

  // A changed document invalidates offsets, including a previous call site.
  $effect(() => {
    void draft;
    origin = start = undefined;
  });

  function reader() { return document.querySelector<HTMLElement>("#editor-section .supplied"); }

  async function show(span: Span, focus: boolean) {
    if (!supplied) return editor?.reveal(span, focus);
    match = span.to > span.from ? span : undefined;
    suppliedLine = active?.doc.lineAt(span.from).number ?? 0;
    await tick();
    reader()?.querySelector("mark")?.scrollIntoView({ block: "nearest" });
    if (focus) reader()?.focus({ preventScroll: true });
  }

  function cancel() {
    if (supplied) {
      match = previousMatch;
      suppliedLine = previousLine;
      const file = reader();
      if (file) file.scrollTop = previousTop;
      file?.focus({ preventScroll: true });
    } else start?.restore();
    start = undefined;
  }

  async function open(next: Mode) {
    if (!start) {
      start = editor?.checkpoint();
      previousLine = suppliedLine;
      previousMatch = match;
      previousTop = reader()?.scrollTop ?? 0;
    }
    if (!start) return;
    mode = next;
    const { from, to } = start.state.selection.main;
    query = mode === "findText" && !supplied && to - from < 120 ? start.state.sliceDoc(from, to).split("\n")[0] ?? "" : "";
    preview();
    await tick();
    if (mode === "findSymbol") symbols?.focus();
    else { input?.focus(); input?.select(); }
  }

  function preview() {
    const pos = supplied ? 0 : start?.state.selection.main.from ?? 0;
    index = Math.max(0, hits.findIndex(hit => hit.from >= pos));
    if (target) void show(target, false);
    else if (!supplied) start?.restore(false);
    else { match = previousMatch; suppliedLine = previousLine; }
  }

  function step(delta: number) {
    if (!hits.length) return;
    index = (index + delta + hits.length) % hits.length;
    if (target) void show(target, false);
  }

  async function jump(def: Definition | undefined, point: Checkpoint) {
    if (!def) return say(t(lang, "findMissing"));
    if (!supplied) origin = point;
    start = undefined;
    if (!def.file) return editor?.reveal(def);
    match = undefined;
    supplied = def.file;
    suppliedLine = def.line;
    await tick();
    reader()?.focus({ preventScroll: true });
    reader()?.querySelector("mark")?.scrollIntoView({ block: "nearest" });
  }

  async function back() {
    const point = origin;
    const fromModule = !!supplied;
    origin = undefined;
    match = undefined;
    supplied = "";
    suppliedLine = 0;
    await tick();
    point?.restore(true, fromModule);
  }

  function accept() {
    if (target) {
      void show(target, true);
      start = undefined;
    }
  }

  function onKey(e: KeyboardEvent) {
    if (!enabled || e.defaultPrevented || e.isComposing || !(e.target instanceof Element) || !e.target.closest("#editor-section")) return;
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && key === "f") void open("findText");
    else if (e.ctrlKey && !e.shiftKey && !e.altKey && key === "g") void open("findLine");
    else if (start && key === "escape") cancel();
    else if (start && key === "enter" && e.target === input && !e.metaKey && !e.ctrlKey) {
      if (mode === "findText") step(e.shiftKey ? -1 : 1);
      else accept();
    } else if (!start && origin && e.altKey && key === "arrowleft") void back();
    else if (!start && !supplied && key === "f12") {
      const point = editor?.checkpoint();
      if (point) void jump(definitionAt(point.state, files), point);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  function leave(e: FocusEvent) {
    if (e.relatedTarget instanceof Node && !bar?.contains(e.relatedTarget)) start = undefined;
  }
</script>

<svelte:window onkeydowncapture={onKey} />

{#if enabled}
  {#if start}
    <div class="find-bar" bind:this={bar} onfocusout={leave}>
      <select aria-label={t(lang, "findMode")} value={mode} onchange={e => open(e.currentTarget.value as Mode)}>
        <option value="findText">{t(lang, "findText")}</option>
        <option value="findLine">{t(lang, "findLine")}</option>
        <option value="findSymbol">{t(lang, "findSymbol")}</option>
      </select>
      {#if mode === "findSymbol"}
        <select class="symbols" bind:this={symbols} aria-label={t(lang, "findSymbol")}
          onchange={e => start && jump(names[e.currentTarget.selectedIndex - 1], start)}>
          <option value="" disabled selected>{names.length ? t(lang, "findSymbol") + " · F12" : t(lang, "findNone")}</option>
          {#each names as def}
            <option value={def.name}>{def.name} · {def.file || "main.nf"} {def.line}</option>
          {/each}
        </select>
      {:else}
        <input bind:this={input} aria-label={t(lang, mode === "findText" ? "findInFile" : "findLine")}
          value={query} oninput={e => { query = e.currentTarget.value; preview(); }}
          placeholder={mode === "findText" ? t(lang, "findInFile") : "1 – " + active?.doc.lines}
          aria-invalid={!!query && !target} autocomplete="off" spellcheck="false" />
        <span role="status" class:missing={query && !target}>
          {#if mode === "findLine"}1 – {active?.doc.lines}
          {:else if query}{hits.length ? (index + 1) + "/" + hits.length : t(lang, "findNone")}{/if}
        </span>
        {#if mode === "findText"}
          {#each [-1, 1] as delta}
            {@const label = t(lang, delta < 0 ? "findPrevious" : "findNext")}
            <button type="button" aria-label={label} title={label} onclick={() => step(delta)} disabled={!hits.length}>
              <span class:up={delta < 0} class:down={delta > 0}><Icon name="arrow" /></span>
            </button>
          {/each}
        {/if}
        <button type="button" aria-label={t(lang, "findGo")} title={t(lang, "findGo")} onclick={accept} disabled={!target}><Icon name="check" /></button>
      {/if}
      <button type="button" aria-label={t(lang, "close")} title={t(lang, "close") + " (Esc)"} onclick={cancel}><Icon name="cross" /></button>
    </div>
  {:else}
    {#if origin}
      <button type="button" aria-keyshortcuts="Alt+ArrowLeft" title={backLabel} aria-label={t(lang, "findBack")} onclick={back}>
        <span class="reverse"><Icon name="arrow" /></span>
      </button>
    {/if}
    <button type="button" class="find" aria-label={t(lang, "findInFile")} {title}
      aria-keyshortcuts="Control+f Meta+f Control+g F12" onmousedown={e => e.preventDefault()} onclick={() => open("findText")}><Icon name="search" /></button>
  {/if}
{/if}

<style>
  .find-bar { display: flex; align-items: center; flex: 1; min-width: 0; gap: 4px; padding-inline-start: 8px; }
  select, input, button { height: 30px; border-radius: 5px; font-size: 13px; color: var(--ink2); }
  input, select { background: var(--paper); border: 1px solid var(--hair); padding-inline: 5px; }
  input, .symbols { flex: 1; min-width: 0; font-family: var(--font-code); color: var(--ink); }
  button { flex: none; width: 30px; display: grid; place-items: center; cursor: pointer; border: 0; background: transparent; }
  button:hover:enabled { color: var(--act); background: var(--act-wash); }
  button:disabled { opacity: .4; cursor: default; }
  span { display: flex; }
  [role="status"] { color: var(--ink2); font-size: 13px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  [role="status"].missing { color: var(--fault); }
  .up { transform: rotate(-90deg); }
  .down { transform: rotate(90deg); }
  .reverse { transform: rotate(180deg); }
</style>

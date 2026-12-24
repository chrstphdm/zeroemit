<script lang="ts">
  import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
  import { HighlightStyle, StreamLanguage, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
  import { groovy } from "@codemirror/legacy-modes/mode/groovy";
  import { linter, lintGutter, setDiagnostics, setDiagnosticsEffect, type Diagnostic as CmDiagnostic } from "@codemirror/lint";
  import { Compartment, EditorSelection, EditorState } from "@codemirror/state";
  import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
  import { tags } from "@lezer/highlight";
  import type { Diagnostic } from "@zeroemit/sim";
  import { onMount } from "svelte";

  interface Props {
    /** Initial content; the component is recreated for another level. */
    code: string;
    label: string;
    help: string;
    wrap: boolean;
    onchange: (code: string) => void;
    onrun: () => void;
    onoverflow: (overflow: boolean) => void;
    lint: (code: string) => Promise<Diagnostic[] | null>;
  }

  let { code, label, help, wrap, onchange, onrun, onoverflow, lint }: Props = $props();
  const wrapping = new Compartment();
  let host: HTMLDivElement;
  let view: EditorView | null = null;

  /** Moves the cursor to a 1-based line and column, and focuses the editor. */
  export function goto(line: number, column: number): void {
    if (view === null) return;
    const doc = view.state.doc;
    const at = doc.line(Math.min(Math.max(line, 1), doc.lines));
    const pos = Math.min(at.from + Math.max(column - 1, 0), at.to);
    view.dispatch({ selection: EditorSelection.cursor(pos), scrollIntoView: true });
    view.focus();
  }

  // A run may finish before the debounced lint of the same draft.
  let lintMarks: CmDiagnostic[] = [];
  let runMark: CmDiagnostic | null = null;

  function marks(): CmDiagnostic[] {
    return runMark ? [...lintMarks, runMark] : lintMarks;
  }

  export function setRunError(d: Diagnostic | null): void {
    if (!view || (!d && !runMark)) return;
    runMark = d ? { ...toRange(view.state, d), severity: "error", message: d.message, source: "run" } : null;
    view.dispatch(setDiagnostics(view.state, marks()));
  }

  export function setCode(text: string): void {
    view?.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
  }

  const highlight = HighlightStyle.define([
    { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.modifier], color: "#6c3f94", fontWeight: "600" },
    { tag: [tags.string, tags.special(tags.string)], color: "#0d6654" },
    { tag: [tags.number, tags.bool, tags.atom, tags.null], color: "#9a4a00" },
    { tag: tags.comment, color: "#5f6b78", fontStyle: "italic" },
    { tag: [tags.variableName, tags.propertyName], color: "#1b2330" },
    { tag: [tags.operator, tags.punctuation, tags.bracket], color: "#4a5566" },
  ]);

  const theme = EditorView.theme({
    "&": { height: "100%", fontSize: "14px", backgroundColor: "var(--paper)", color: "var(--ink)" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "var(--font-code)", lineHeight: "22px", padding: "12px 0" },
    ".cm-content": {
      // JetBrains Mono also draws arrows through contextual alternates.
      fontVariantLigatures: "none", fontFeatureSettings: '"liga" 0, "calt" 0',
      caretColor: "var(--ink)", padding: "0 24px 0 4px",
    },
    ".cm-line": { paddingLeft: "4ch", textIndent: "-4ch" },
    ".cm-cursor, .cm-dropCursor": { borderLeft: "2px solid var(--ink)" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection": {
      backgroundColor: "var(--select) !important",
    },
    // Translucent: the selection layer is drawn under the lines, so an opaque
    // active line would hide a selection on the cursor's line.
    ".cm-activeLine": { backgroundColor: "rgb(27 35 48 / 0.045)" },
    ".cm-gutters": { backgroundColor: "var(--paper)", color: "var(--mute)", border: "none", paddingLeft: "8px" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--ink)" },
    ".cm-lineNumbers .cm-gutterElement": { padding: "0 10px 0 6px", minWidth: "32px" },
    ".cm-matchingBracket": { backgroundColor: "var(--act-wash)", outline: "1px solid #b7c8ee" },
    ".cm-lintRange-error": { backgroundImage: "none", textDecoration: "underline wavy var(--fault)", textUnderlineOffset: "4px" },
    ".cm-lintRange-warning": { backgroundImage: "none", textDecoration: "underline dotted #9a6a00", textUnderlineOffset: "4px" },
    ".cm-tooltip": { border: "1px solid var(--hair)", borderRadius: "8px", boxShadow: "var(--shadow-pop)", backgroundColor: "var(--paper)", overflow: "hidden" },
    ".cm-diagnostic": { fontFamily: "var(--font-ui)", fontSize: "14px", padding: "6px 10px", borderLeft: "none" },
    ".cm-diagnostic-error": { color: "var(--fault)" },
    ".cm-diagnostic-warning": { color: "#7a5300" },
    ".cm-lint-marker": { width: "0.9em", height: "0.9em" },
  });

  function toRange(state: EditorState, d: Diagnostic): { from: number; to: number } {
    const doc = state.doc;
    const line = doc.line(Math.min(Math.max(d.line, 1), doc.lines));
    const from = Math.min(line.from + Math.max(d.column - 1, 0), line.to);
    // Underline the word at the position, or one character.
    const rest = doc.sliceString(from, line.to);
    const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest)?.[0].length ?? 1;
    return { from, to: Math.min(from + word, line.to) };
  }

  onMount(() => {
    const lintExtension = linter(
      async (v): Promise<CmDiagnostic[]> => {
        const { state } = v;
        const diagnostics = await lint(state.doc.toString());
        if (state.doc !== v.state.doc || !diagnostics) return marks();
        lintMarks = diagnostics.map((d) => ({
          ...toRange(state, d),
          severity: d.severity === "error" ? "error" : "warning",
          message: d.message,
          source: "nextflow lint",
        }));
        return marks();
      },
      { delay: 400 },
    );
    view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: code,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          highlightActiveLine(),
          EditorState.tabSize.of(4),
          // The levels indent by 4; the Groovy mode would otherwise indent new lines by 2.
          indentUnit.of("    "),
          wrapping.of(wrap ? EditorView.lineWrapping : []),
          StreamLanguage.define(groovy),
          syntaxHighlighting(highlight),
          lintGutter(),
          lintExtension,
          EditorState.transactionExtender.of(tr => tr.docChanged ? { effects: setDiagnosticsEffect.of([]) } : null),
          keymap.of([
            { key: "Mod-Enter", run: () => (onrun(), true), preventDefault: true },
            indentWithTab,
            ...defaultKeymap,
            ...historyKeymap,
          ]),
          EditorView.contentAttributes.of({ tabindex: "0", "aria-label": label, "aria-describedby": "editor-help" }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) {
              lintMarks = [];
              runMark = null;
              onchange(u.state.doc.toString());
            }
          }),
          theme,
        ],
      }),
    });
    // CodeMirror resizes its content when long lines enter the viewport.
    const scroller = view.scrollDOM;
    const observer = new ResizeObserver(() => onoverflow(scroller.scrollWidth > scroller.clientWidth + 1));
    observer.observe(scroller);
    observer.observe(view.contentDOM);
    return () => {
      observer.disconnect();
      view?.destroy();
    };
  });

  // Reconfigure the existing document in place, keeping its selection and undo history.
  $effect(() => {
    if (view && (wrapping.get(view.state) === EditorView.lineWrapping) !== wrap) {
      view.dispatch({ effects: wrapping.reconfigure(wrap ? EditorView.lineWrapping : []), scrollIntoView: view.hasFocus });
    }
  });
</script>

<div class="editor" bind:this={host}></div>
<p id="editor-help" class="visually-hidden">{help}</p>

<style>
  .editor {
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }
</style>

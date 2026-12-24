<script lang="ts">
  import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
  import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
  import { linter, lintGutter, setDiagnostics, setDiagnosticsEffect, type Diagnostic as CmDiagnostic } from "@codemirror/lint";
  import { Compartment, EditorSelection, EditorState } from "@codemirror/state";
  import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
  import { tags } from "@lezer/highlight";
  import type { Diagnostic } from "@zeroemit/sim";
  import { columnOffset, diagnosticWidth } from "../lib/editor-diagnostics.js";
  import { nextflowSyntax } from "../lib/editor-syntax.js";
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
  let followJump = false;

  // A wrapped line can move outside the viewport as CodeMirror replaces
  // estimated heights with measurements. Use the logical block in that case.
  let jumpLine: number | null = null;
  function trackLine() {
    if (!view) return;
    jumpLine = view.state.doc.lineAt(view.state.selection.main.head).number;
    requestAnimationFrame(checkJump);
  }

  function stopTracking() {
    followJump = false;
    jumpLine = null;
  }

  function checkJump() {
    if (!view || jumpLine === null) return;
    const scroller = view.scrollDOM;
    if (!scroller.clientHeight) return;
    const block = view.lineBlockAt(view.state.selection.main.head);
    const top = block.top + view.documentPadding.top;
    if (top + block.height <= scroller.scrollTop || top >= scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = top - scroller.clientHeight / 2;
    }
  }

  // Keep the original selection and viewport while previewing search results.
  export function checkpoint() {
    if (!view) return;
    const { state } = view;
    const scroll = view.scrollSnapshot();
    return {
      state,
      restore(focus = true, wasHidden = false) {
        if (!view || view.state.doc !== state.doc) return;
        if (focus) view.focus();
        view.dispatch({ selection: state.selection, effects: scroll });
        // Chrome may collapse the native caret at the start when a hidden
        // contenteditable is shown. CodeMirror can still have the same model
        // selection, so it has no selection change to write back to the DOM.
        if (wasHidden && view.hasFocus) {
          const { anchor, head } = state.selection.main;
          const a = view.domAtPos(anchor);
          const b = view.domAtPos(head);
          view.dom.ownerDocument.getSelection()?.setBaseAndExtent(a.node, a.offset, b.node, b.offset);
        }
        if (focus) trackLine();
        else stopTracking();
      },
    };
  }

  export function reveal({ from, to }: { from: number; to: number }, focus = true) {
    if (!view) return;
    const range = EditorSelection.range(from, to);
    if (focus) view.focus();
    view.dispatch({ selection: range, effects: EditorView.scrollIntoView(range, { y: "center" }) });
    trackLine();
  }

  /** Moves the cursor to a 1-based line and column, and focuses the editor. */
  export function goto(line: number, column: number): void {
    if (view === null) return;
    const doc = view.state.doc;
    const at = doc.line(Math.min(Math.max(line, 1), doc.lines));
    const pos = at.from + columnOffset(at.text, column);
    view.dispatch({ selection: EditorSelection.cursor(pos), effects: EditorView.scrollIntoView(pos, { y: "center" }) });
    view.focus();
    followJump = true;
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
    const from = line.from + columnOffset(line.text, d.column);
    const width = diagnosticWidth(doc.sliceString(from, line.to), d);
    return { from, to: Math.min(from + width, line.to) };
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
          nextflowSyntax,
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
          EditorView.domEventHandlers({
            wheel: stopTracking,
            pointerdown: stopTracking,
          }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged || (u.focusChanged && !u.view.hasFocus)) stopTracking();
            if (u.selectionSet) {
              followJump = false;
              // Keyboard selection within the same line can precede its first paint.
              if (jumpLine !== null && u.state.doc.lineAt(u.state.selection.main.head).number !== jumpLine) jumpLine = null;
            }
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
    scroller.addEventListener("scroll", checkJump);
    const observer = new ResizeObserver(entries => {
      onoverflow(scroller.scrollWidth > scroller.clientWidth + 1);
      // A Flow preview or a window resize can hide the search hit without a
      // scroll event. Keep following the line until the user moves away.
      checkJump();
      if (followJump && view?.hasFocus && entries.some(entry => entry.target === scroller)) {
        view.dispatch({ effects: EditorView.scrollIntoView(view.state.selection.main, { y: "center" }) });
      }
    });
    observer.observe(scroller);
    observer.observe(view.contentDOM);
    return () => {
      scroller.removeEventListener("scroll", checkJump);
      observer.disconnect();
      view?.destroy();
      view = null;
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

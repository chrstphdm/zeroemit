import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState, type Text } from "@codemirror/state";
import { nextflowSyntax } from "./editor-syntax.js";

export type Span = { from: number; to: number };
export type Definition = Span & { name: string; file: string; line: number };

export function occurrences(text: string, query: string): Span[] {
  if (!query) return [];
  const literal = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return Array.from(text.matchAll(new RegExp(literal, "giu")), ({ index, 0: match }) =>
    ({ from: index, to: index + match.length }));
}

export function lineStart(doc: Text, query: string): Span | undefined {
  const number = Number(query);
  if (!/^\d+$/.test(query) || number < 1 || number > doc.lines) return;
  const { from } = doc.line(number);
  return { from, to: from };
}

export function readOnlyState(code: string): EditorState {
  return EditorState.create({ doc: code, extensions: [nextflowSyntax, EditorState.readOnly.of(true)] });
}

// Index the same declarations that the editor highlights, even below the viewport.
// Only a supplied module explicitly included in this draft can contribute a name.
export function definitions(state: EditorState, files: Record<string, string>, file = ""): Definition[] {
  const result: Definition[] = [];
  const tree = ensureSyntaxTree(state, state.doc.length);
  tree?.iterate({ enter({ name, from, to }) {
    if (name === "nfDefinition") {
      result.push({ name: state.sliceDoc(from, to), from, to, file, line: state.doc.lineAt(from).number });
    } else if (!file && name === "nfDeclaration" && state.sliceDoc(from, to) === "include") {
      const match = /^\s*\{\s*(\w+)\s*\}\s*from\s*(['"])\.\/(modules\/[\w-]+)(?:\.nf)?\2/.exec(state.sliceDoc(to));
      if (!match) return;
      const path = match[3] + ".nf";
      const code = files[path];
      if (code) result.push(...definitions(readOnlyState(code), {}, path).filter(d => d.name === match[1]));
    }
  } });
  return result;
}

export function definitionAt(state: EditorState, files: Record<string, string>): Definition | undefined {
  const { from, to } = state.selection.main;
  const word = state.wordAt(from);
  if (!word || to > word.to) return;
  const name = state.sliceDoc(word.from, word.to);
  return definitions(state, files).find(d => d.name === name);
}

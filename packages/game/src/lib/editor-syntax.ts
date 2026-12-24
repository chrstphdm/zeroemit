import { HighlightStyle, StreamLanguage, syntaxHighlighting } from "@codemirror/language";
import { groovy } from "@codemirror/legacy-modes/mode/groovy";
import { Tag } from "@lezer/highlight";

const tokenTable = {
  nfDeclaration: Tag.define(),
  nfDefinition: Tag.define(),
  nfSection: Tag.define(),
  nfQualifier: Tag.define(),
  nfCall: Tag.define(),
};

const processSections = new Set(["input", "output", "when", "script", "exec", "stub"]);
const workflowSections = new Set(["take", "main", "emit", "publish"]);
const qualifiers = new Set(["tuple", "val", "path", "each", "env", "stdin", "stdout"]);

// Keep Groovy's own state at the top level so the stream parser still copies
// its tokenizer stack when restarting from a previously parsed line.
function startState(unit: number) {
  return Object.assign({ depth: 0, block: "", section: "", previous: "" }, groovy.startState!(unit));
}

const language = StreamLanguage.define<ReturnType<typeof startState>>({
  name: "nextflow",
  indent: groovy.indent!,
  languageData: groovy.languageData!,
  startState,
  tokenTable,
  token(stream, state) {
    const style = groovy.token(stream, state);
    const word = stream.current();
    if (style === "comment" || !word.trim()) return style;
    const previous = state.previous;
    state.previous = word;

    // Count only punctuation emitted outside strings and comments. Nested
    // maps and closure labels can use exactly the same names as sections.
    if (!style) {
      if ("([{".includes(word)) state.depth++;
      if (")]}".includes(word)) state.depth = Math.max(0, state.depth - 1);
      if (word === "}" && !state.depth && state.block !== "include") {
        state.block = state.section = "";
      }
      return style;
    }
    if (style !== "variable" && style !== "property") return style;

    if (!state.depth && style === "variable") {
      if (previous === "def" || (previous === state.block && /^(process|workflow)$/.test(previous))) {
        return "nfDefinition";
      }
      if (word === "from" && state.block === "include") {
        state.block = "";
        return "nfDeclaration";
      }
      if (/^(process|workflow|include|output|params)$/.test(word) &&
          stream.match(/^\s*(?:\w+\s*)?(?:\{|$)/, false)) {
        state.block = word;
        return "nfDeclaration";
      }
    }

    if (state.depth === 1) {
      const label = word.replace(/:$/, "");
      const section = (state.block === "process" && processSections.has(label)) ||
        (state.block === "workflow" && workflowSections.has(label));
      if (section && (word.endsWith(":") || stream.match(/^\s*:/, false))) {
        state.section = label;
        return "nfSection";
      }
      const port = state.block === "process" && (state.section === "input" || state.section === "output");
      if (port && qualifiers.has(word) &&
          (stream.match(/^\s*[(\w'"]/, false) || word === "stdin" || word === "stdout")) {
        return "nfQualifier";
      }
    }

    if (!word.endsWith(":") && stream.match(/^\s*[({]/, false)) return "nfCall";
    return style;
  },
});

export const nextflowSyntax = [
  language,
  syntaxHighlighting(HighlightStyle.define([
    { tag: tokenTable.nfDeclaration, color: "#6c3f94", fontWeight: "600" },
    { tag: tokenTable.nfSection, color: "#6c3f94", fontWeight: "600", fontStyle: "italic" },
    { tag: tokenTable.nfQualifier, color: "var(--ink)", fontStyle: "italic" },
    { tag: [tokenTable.nfDefinition, tokenTable.nfCall], color: "var(--ink)", fontWeight: "600" },
  ])),
];

import { join } from "node:path";
import { syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { loadPack } from "@zeroemit/levels/node";
import { expect, it } from "vitest";
import { nextflowSyntax } from "./editor-syntax.js";
import { levelSource } from "./level-source.js";

const { levels } = await loadPack(join(import.meta.dirname, "../../../../levels"));

function starter(act: number, order: number) {
  return levelSource(levels.find(({ level }) => level.act === act && level.order === order)!.level).starter;
}

function tokens(source: string | EditorState) {
  const state = typeof source === "string" ? EditorState.create({ doc: source, extensions: [nextflowSyntax] }) : source;
  const result: Record<string, string[]> = {};
  syntaxTree(state).iterate({
    enter({ name, from, to }) {
      (result[name] ??= []).push(state.doc.sliceString(from, to));
    },
  });
  return result;
}

it("keeps the first lesson's single-quoted message intact", () => {
  const t = tokens(starter(1, 1));
  expect(t.keyword).toEqual(["def", "def", "def"]);
  expect(t.string).toContain("'Tile ${tile}, zone ${zone}: ${oil} units of oil'");
  expect(t.nfCall).toEqual(["println"]);
});

it("finds method calls on continuation lines and before closures", () => {
  expect(tokens(starter(3, 2)).nfCall).toEqual(["fromPath", "splitCsv", "view"]);
  const t = tokens(starter(4, 2));
  expect(t.nfDeclaration).toEqual(["process", "workflow"]);
  expect(t.nfDefinition).toEqual(["SIEVE"]);
  expect(t.nfSection).toEqual(["input:", "output:", "script:"]);
  expect(t.nfQualifier).toEqual(["tuple", "val", "path", "tuple", "val", "path"]);
  expect(t.nfCall).toEqual(expect.arrayContaining(["fromPath", "map", "SIEVE", "view"]));
});

it("distinguishes included modules and named workflows from calls", () => {
  const t = tokens(starter(5, 4));
  expect(t.nfDeclaration).toEqual(["include", "from", "workflow", "workflow"]);
  expect(t.nfDefinition).toEqual(["prepare"]);
  expect(t.nfSection).toEqual(["take:", "main:", "emit:"]);
  expect(t.nfCall).toEqual(expect.arrayContaining(["prepare", "SIEVE"]));
});

it("distinguishes function declarations from calls and local variables", () => {
  expect(tokens(starter(1, 4)).nfDefinition).toEqual(["total"]);
  expect(tokens(starter(1, 1)).nfDefinition).toBeUndefined();
});

it("leaves homonyms, comments, triple quotes and interpolation to Groovy", () => {
  const t = tokens(`/*
process EXAMPLE { input: }
*/
workflow {
    def path = file('report.csv')
    def fields = [input: path.name, main: 'path', output: 'map()']
    def message = """
        process EXAMPLE { input: }
        \${path.name}
    """
    // workflow { REPORT(path) }
    println(fields.input + fields.output + message)
}`);
  expect(t.nfDeclaration).toEqual(["workflow"]);
  expect(t.nfSection).toBeUndefined();
  expect(t.nfQualifier).toBeUndefined();
  expect(t.nfCall).toEqual(["file", "println"]);
  expect(t.comment).toContain("// workflow { REPORT(path) }");
  expect(t.string).toContain("process EXAMPLE { input: }");
  expect(t.variableName?.filter(name => name === "path")).toHaveLength(3);
});

it("updates roles after an edit and separates an input qualifier from its namesake", () => {
  const doc = `process READ {
    input:
    path path
    output:
    path 'copy'
    script:
    """
    cp \${path} copy
    """
}
workflow {
    READ(file('report.csv')).view()
}`;
  const state = EditorState.create({ doc, extensions: [nextflowSyntax] });
  const t = tokens(state);
  expect(t.nfQualifier).toEqual(["path", "path"]);
  expect(t.variableName).toEqual(["path", "path"]);
  const edited = state.update({ changes: [
    { from: 0, insert: "/* " },
    { from: doc.indexOf("workflow"), insert: "*/ " },
  ] }).state;
  expect(tokens(edited).nfDefinition).toBeUndefined();
  expect(tokens(edited).nfCall).toEqual(["READ", "file", "view"]);
});

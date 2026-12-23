import { levelFiles, type Level } from "@zeroemit/levels";

/** One draft per lesson. The executable pipeline is supplied when only the
 * launch profile changes. Never save a read-only dependency as the draft. */
export function levelSource(level: Level) {
  const files = Object.fromEntries(levelFiles(level, "starter"));
  const answer = levelFiles(level, "solution");
  const editable = typeof level.starter !== "string" && Object.hasOwn(level.starter, "nextflow.config")
    ? "nextflow.config" : "main.nf";
  const starter = files[editable];
  const solution = answer.get(editable);
  if (starter === undefined || solution === undefined || files["main.nf"] === undefined) {
    throw Error(level.id + ": incomplete program");
  }
  delete files[editable];
  if (answer.size !== Object.keys(files).length + 1 ||
    Object.keys(files).some(path => files[path] !== answer.get(path))) {
    throw Error(level.id + ": a browser exercise may change only one file");
  }
  return { editable, files, starter, solution };
}

export function program(source: { editable: string; files: Record<string, string> }, draft: string) {
  if (source.editable === "main.nf") return { code: draft, files: source.files };
  const { "main.nf": code, ...files } = source.files;
  if (code === undefined) throw Error("Missing fixed pipeline");
  return { code, files: { ...files, [source.editable]: draft } };
}

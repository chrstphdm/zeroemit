/** Fixtures shared by the CLI tests (not a test file itself). */
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse, stringify } from "yaml";

const example = parse(await readFile(new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url), "utf8"));

/** A valid local level built from the example level. */
export const localLevel = (id: string, act: number, order: number, title: string): string =>
  stringify({ ...example, id, act, order, mode: "local", title: { fr: title, en: `${title} (en)` }, tests: { "tests/main.nf.test": "// test\n" } });

/** A pack in a temporary folder, recorded in `cleanup` for removal. */
export async function makePack(id: string, cleanup: string[], files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "zeroemit-cli-"));
  cleanup.push(dir);
  await writeFile(join(dir, "pack.yaml"), `format: 1\nid: ${id}\ntitle:\n  fr: Pack ${id}\n  en: ${id} pack\n`);
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(dir, path, ".."), { recursive: true });
    await writeFile(join(dir, path), content);
  }
  return dir;
}

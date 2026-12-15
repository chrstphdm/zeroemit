import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const files = { "data/a.txt": "hello\nworld\n", "data/empty.txt": "", "data/.hidden": "x", "data/.a.b": "x", "data/.tar.gz": "x", "data/sub/b.txt": "bee", "data/blank.txt": "\n\nx\n\n" };
const lines = (body: string) => run(`workflow {\n${body}\n}\n`, { files });

describe("Path (family 6, #137)", () => {
  it("answers the filesystem questions on files and directories", () => {
    const body = ["file('data/a.txt').exists()", "file('data/nope').exists()", "file('data').isDirectory()", "file('data/a.txt').isFile()", "file('data/empty.txt').isEmpty()", "file('data/nope').isEmpty()", "file('data/a.txt').size()", "file('data/.hidden').isHidden()", "file('data/a.txt').scheme"].map((x) => `    println(${x})`).join("\n");
    expect(lines(body).stdout).toEqual(["true", "false", "true", "true", "true", "true", "12", "true", "file"]);
  });

  it("navigates with parent, resolve, `/` and relativize", () => {
    const body = ["file('data/sub/b.txt').parent.name", "file('data').resolve('sub/b.txt').text", "(file('data') / 'sub' / 'b.txt').text", "file('data/a.txt').resolveSibling('empty.txt').name", "file('data').relativize(file('data/sub/b.txt'))"].map((x) => `    println(${x})`).join("\n");
    expect(lines(body).stdout).toEqual(["sub", "bee", "bee", "empty.txt", "sub/b.txt"]);
  });

  it("reads lines like Groovy and lists files by pattern", () => {
    expect(lines("    println(file('data/blank.txt').readLines())\n    println(file('data/a.txt').getText().size())\n    println(files('data/*').collect { f -> f.name }.sort())").stdout).toEqual(["[, , x, ]", "12", "[a.txt, blank.txt, empty.txt]"]);
    expect(lines("    println(file('data/a.txt').eachLine { l -> l.size() })").stdout).toEqual(["5"]);
  });

  it("refuses what depends on the machine or was not checked", () => {
    for (const call of ["file('data/nope').size()", "file('data/a.txt').lastModified()", "file('data/a.txt').toUriString()", "file('data').resolve('../x')", "file('data').relativize(file('other/x'))", "file('data/a.txt').eachLine { l, n -> l }"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });

  it("cuts a simple name at the first dot after the first character, and lists hidden files for a dotted pattern (probed)", () => {
    const out = lines("    println(file('data/.a.b').simpleName)\n    println(file('data/.tar.gz').simpleName)\n    println(files('data/.*').collect { f -> f.name }.sort())\n    println(files('data/*').size())");
    expect(out.stdout).toEqual([".a", ".tar", "[.a.b, .hidden, .tar.gz]", "3"]);
  });

  it("refuses what depends on the folder the script runs in", () => {
    for (const call of ["file('data/a.txt').parent.parent.name", "file('data/a.txt').parent.parent.parent"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });
});

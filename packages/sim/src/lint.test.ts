import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Diagnostic } from "./parser/parse.js";
import { lintScript } from "./lint.js";

const corpus = new URL("../../../conformance/parser/", import.meta.url);
const expected = JSON.parse(readFileSync(new URL("expected.json", corpus), "utf8")) as {
  nextflow: string;
  files: Record<string, Diagnostic[]>;
};

/**
 * Corpus files whose diagnostics the simulator does not reproduce yet. The
 * test fails as soon as one passes, so that it is removed from this list.
 */
const PENDING = new Set<string>([]);

const read = (file: string) => readFileSync(new URL(file, corpus), "utf8");

describe("lint corpus (conformance/parser, recorded with nextflow lint)", () => {
  it("was recorded with the pinned Nextflow version", () => {
    const pinned = readFileSync(new URL("../../../.nextflow-version", import.meta.url), "utf8").trim();
    expect(expected.nextflow).toBe(pinned);
  });

  for (const [file, want] of Object.entries(expected.files)) {
    const test = PENDING.has(file) ? it.fails : it;
    test(`${file}: same diagnostics as Nextflow`, () => {
      expect(lintScript(read(file)).diagnostics).toEqual(want);
    });
  }
});

describe("lintScript robustness", () => {
  it("never throws on a script cut at any line (what a player types is often unfinished)", () => {
    for (const file of Object.keys(expected.files)) {
      const lines = read(file).split("\n");
      for (let n = 0; n <= lines.length; n++) {
        const text = lines.slice(0, n).join("\n");
        expect(() => lintScript(text), `${file} cut after line ${n}`).not.toThrow();
      }
    }
    // Hundreds of parses: about 2 s locally, over 5 s on GitHub runners.
  }, 60_000);
});

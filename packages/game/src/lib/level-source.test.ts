import { readFileSync } from "node:fs";
import { parseLevel, type Level } from "@zeroemit/levels";
import { expect, it } from "vitest";
import { levelSource, program } from "./level-source.js";

const parsed = parseLevel(readFileSync(new URL("../../../../levels/act-05-the-treatment-chain/04-share-the-sieve.yaml", import.meta.url), "utf8"));
if (!parsed.ok) throw Error("Invalid module level");
const level = parsed.level;
const main = "workflow { println(1) }\n";
const configuration: Level = { ...level, starter: { "main.nf": main, "nextflow.config": "before" },
  solution: { "main.nf": main, "nextflow.config": "after" } };

it("keeps supplied modules when the main program is edited", () => {
  const input = levelSource(level);
  expect(input.editable).toBe("main.nf");
  expect(program(input, "draft").code).toBe("draft");
  expect(input.files["modules/sieve.nf"]).toContain("process SIEVE");
  expect(input.files["main.nf"]).toBeUndefined();
});

it("uses the draft as configuration, never as the executable script or the supplied module", () => {
  const input = levelSource(configuration);
  expect(input).toMatchObject({ editable: "nextflow.config", starter: "before", solution: "after" });
  const result = program(input, "draft");
  expect(result.code).toBe(main);
  expect(result.files["nextflow.config"]).toBe("draft");
  expect(result.files["main.nf"]).toBeUndefined();
  expect(input.files["nextflow.config"]).toBeUndefined();
  expect(() => levelSource({ ...configuration, solution: { "main.nf": "different", "nextflow.config": "after" } })).toThrow(/one file/);
});

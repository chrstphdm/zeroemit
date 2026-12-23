import { describe, expect, it } from "vitest";
import { javaMajor, nextflowVersion, runChecks, type ToolOutputs } from "./doctor.js";
import { formatReport } from "./report.js";

const allGood: ToolOutputs = {
  java: 'openjdk version "21.0.5" 2024-10-15 LTS\nOpenJDK Runtime Environment Temurin-21.0.5+11',
  nextflow: "\n      nextflow version 26.10.7.15252\n",
  nfTest: "nf-test 0.9.5\nhttps://www.nf-test.com",
  node: "v24.11.0",
  apptainer: "apptainer version 1.6.1\n",
  stationsImage: "sha256:0123\n",
};

describe("version parsing", () => {
  it("reads the Java major version, old and new formats", () => {
    expect(javaMajor('openjdk version "21.0.5" 2024-10-15')).toBe(21);
    expect(javaMajor('java version "1.8.0_402"')).toBe(8);
    expect(javaMajor('openjdk version "17" 2021-09-14')).toBe(17);
    expect(javaMajor("nothing")).toBeNull();
  });

  it("reads the Nextflow version without its build number", () => {
    expect(nextflowVersion("nextflow version 26.10.7.15252")).toBe("26.10.7");
  });
});

describe("runChecks", () => {
  it("passes with the pinned tools", () => {
    expect(runChecks(allGood).map((r) => r.status)).toEqual(["ok", "ok", "ok", "ok", "ok", "ok"]);
  });

  it("fails on missing or wrong required tools, warns for Apptainer and another nf-test", () => {
    const results = runChecks({ java: 'java version "1.8.0_402"', nextflow: "nextflow version 25.04.1.5000", nfTest: "0.9.2", node: "v22.1.0", apptainer: null, stationsImage: null });
    expect(results.map((r) => [r.tool, r.status, r.found])).toEqual([
      ["java", "fail", "8"],
      ["nextflow", "fail", "25.04.1"],
      ["nf-test", "warn", "0.9.2"],
      ["node", "fail", "v22.1.0"],
      ["apptainer", "warn", "-"],
    ]);
    const report = formatReport(runChecks({ ...allGood, apptainer: null, stationsImage: null }), "en");
    expect(report).toContain("warn  apptainer -");
    expect(report).not.toContain("Everything is ready");
    expect(results[1]?.fix?.en).toContain("NXF_VER=26.10.7");
  });

  it("warns when Apptainer is there but the stations image is not built yet", () => {
    const image = runChecks({ ...allGood, stationsImage: null }).at(-1);
    expect(image).toMatchObject({ tool: "image", status: "warn", found: "-" });
    expect(image?.fix?.en).toMatch(/^The stations image zeroemit-stations-\d+\.sif is not built yet/);
  });

  it("reports missing tools", () => {
    const results = runChecks({ java: null, nextflow: null, nfTest: null, node: null, apptainer: null, stationsImage: null });
    expect(results.filter((r) => r.status === "fail").map((r) => r.tool)).toEqual(["java", "nextflow", "nf-test", "node"]);
  });
});

describe("formatReport", () => {
  it("lists each tool, with fixes and a summary in the player's language", () => {
    const report = formatReport(runChecks({ ...allGood, nextflow: null }), "fr");
    expect(report).toContain("  ok    java     21");
    expect(report).toContain("  FAIL  nextflow -\n        Installe Nextflow");
    expect(report).toContain("1 outil(s) à installer ou corriger.");
    expect(formatReport(runChecks(allGood), "en")).toContain("Everything is ready for the local mode.");
  });
});

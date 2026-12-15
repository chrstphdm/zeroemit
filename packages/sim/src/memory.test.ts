import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const lines = (body: string) => run(`workflow {\n${body}\n}\n`);

describe("MemoryUnit (family 6, #137)", () => {
  it("prints the largest unit with one decimal at most", () => {
    const body = ["1.GB", "1500.MB", "1536.B", "1025.B", "1280.B", "1048575.B", "0.B", "1023.B"].map((x) => `    println(${x})`).join("\n");
    expect(lines(body).stdout).toEqual(["1 GB", "1.5 GB", "1.5 KB", "1 KB", "1.2 KB", "1024 KB", "0", "1023 B"]);
  });

  it("adds, scales, compares and converts", () => {
    const body = ["1.KB + 512.B", "2.GB * 1.5", "1.GB / 3", "1.GB == 1024.MB", "1.GB < 2.GB", "1.GB.toMega()", "1.GB.toGiga()", "2.GB.toUnit('MB')", "0.5.GB"].map((x) => `    println(${x})`).join("\n");
    expect(lines(body).stdout).toEqual(["1.5 KB", "3 GB", "341.3 MB", "true", "true", "1024", "1", "2048", "512 MB"]);
  });

  it("reads strings and integers with `as MemoryUnit`", () => {
    expect(lines("    println('1.5 GB' as MemoryUnit)\n    println('512 MB' as MemoryUnit)\n    println(1024 as MemoryUnit)\n    println('1 G' as MemoryUnit)").stdout).toEqual(["1.5 GB", "512 MB", "1 KB", "1 GB"]);
    expect(lines("    println('abc' as MemoryUnit)").error?.message).toContain("Not a valid FileSize value: 'abc'");
    expect(lines("    println(2.GB.toUnit('gb'))").error?.message).toContain("Not a valid memory unit: gb");
  });

  it("refuses what it cannot reproduce", () => {
    for (const call of ["1.EB", "1.5.B", "1.GB + 5", "1.GB * 2.GB", "1.GB - 2.GB", "'1 gb' as MemoryUnit", "2.GB.toBytes()", "1.GB == '1 GB'"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });

  it("refuses a zero quantity in a comparison, and the types Nextflow stops on (probed)", () => {
    for (const call of ["0.B == 0", "0.B == 0.B", "0 == 0.B", "0.B < 1", "1 > 0.B", "1.GB == 1.s", "1.GB == true", "1.GB == [1]", "1.GB.toMega", "1.GB.toMEGA()"]) {
      expect(lines(`    println(${call})`).error, call).toBeDefined();
    }
  });
});

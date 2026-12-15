import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const lines = (body: string) => run(`workflow {\n${body}\n}\n`);

describe("Duration (family 6, #137)", () => {
  it("prints like Nextflow: tenths of a second under a minute, whole seconds above", () => {
    const body = ["1500.ms", "59950.ms", "60500.ms", "3661500.ms", "90.min", "36.h", "0.ms", "999.ms"].map((x) => `    println(${x})`).join("\n");
    expect(lines(body).stdout).toEqual(["1.5s", "60s", "1m 1s", "1h 1m 2s", "1h 30m", "1d 12h", "0ms", "999ms"]);
  });

  it("adds, scales, divides and compares", () => {
    const body = ["1.h + 30.min", "2.h - 30.min", "1.h * 1.5", "1.s / 3", "7.ms / 2", "1.h == 60.min", "1.h < 2.h", "1.s == 1000", "1.h.toMinutes()", "90.min.toHours()", "0.5.h"].map((x) => `    println(${x})`).join("\n");
    expect(lines(body).stdout).toEqual(["1h 30m", "1h 30m", "1h 30m", "333ms", "4ms", "true", "true", "true", "60", "1", "30m"]);
  });

  it("reads strings and integers with `as Duration`", () => {
    expect(lines("    println('1day 6hours 3minutes 30seconds' as Duration)\n    println('90 min' as Duration)\n    println(1000 as Duration)").stdout).toEqual(["1d 6h 3m 30s", "1h 30m", "1s"]);
    expect(lines("    println('abc' as Duration)").error?.message).toContain("Not a valid duration value: abc");
  });

  it("is false when empty, and refuses what Nextflow fails on", () => {
    expect(lines("    println(0.s ? 'y' : 'n')").stdout).toEqual(["n"]);
    expect(lines("    println((-1).h)").error?.message).toContain("Duration unit cannot be a negative number");
    for (const call of ["1.h - 2.h", "1.h + 5", "1.h * 2.h", "1.h / -1", "1.s == '1s'", "30.d.toMillis()", "[2.h, 1.h].max()", "0.s == 0", "0.s < 1.s", "0 == 0.s", "1.s == true", "1.s == [1000]", "1.s != 1.GB"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });

  it("keeps the exact names of the conversions (probed against Nextflow)", () => {
    expect(lines("    println(1.h.getHours())\n    println(1.h.hours)").stdout).toEqual(["1", "1"]);
    for (const call of ["1.h.toseconds()", "1.h.gethours()", "1.h.toMinutes", "1.h.getHours"]) {
      expect(lines(`    println(${call})`).error, call).toBeDefined();
    }
  });
});

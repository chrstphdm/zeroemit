import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const workflow = (body: string): string => `workflow {\n${body}\n}\n`;
const lines = (body: string) => run(workflow(body));

describe("numbers (family 4, #137)", () => {
  it("reports the errors the real Nextflow reports", () => {
    expect(lines("    println(7 / 0)").error).toMatchObject({ kind: "script", message: "Division by zero" });
    expect(lines("    println(7.5 % 0)").error?.message).toBe("Division by zero");
    expect(lines("    println(7 % 0)").error?.message).toBe("/ by zero");
    expect(lines("    println(7.intdiv(0))").error?.message).toBe("/ by zero");
  });

  it("refuses what gives a Double or a Long, instead of guessing", () => {
    for (const call of ["2 ** -1", "2 ** 0.5", "2.5 ** 1.5", "2.5 ** -1", "2 ** 31", "1.5e3", "1.5f", "2147483647 + 1", "1234.5.round(-1)"]) {
      expect(lines(`    println(${call})`).error?.kind, call).toBe("unsupported");
    }
  });

  it("stops like Nextflow on a method a number does not have", () => {
    for (const call of ["1.5.floor()", "3.round()", "5.max(7)"]) {
      const error = lines(`    println(${call})`).error;
      expect(error?.kind, call).toBe("script");
      expect(error?.message, call).toContain("Missing process or function");
    }
  });

  it("prints a decimal the way BigDecimal.toString does", () => {
    expect(lines("    println(10 / 0.5)\n    println(1000 / 0.5)\n    println(0.0000001)\n    println(0 / 0.5)").stdout).toEqual(["2E+1", "2.00E+3", "1E-7", "0E+1"]);
  });

  it("keeps == numeric but equals() strict, as Java does", () => {
    expect(lines("    println(2 == 2.0)\n    println([2].contains(2.0))\n    println([1.5].contains(1.50))\n    println([1.5].contains(1.5))\n    println([1.5].indexOf(1.5))").stdout).toEqual(["true", "false", "false", "true", "0"]);
  });

  it("cannot use a decimal as a map key", () => {
    expect(lines("    def m = [(1.5): 1]\n    println(m)").error?.kind).toBe("unsupported");
  });
});

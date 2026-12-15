import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const play = (body: string) => run(`workflow {\n${body}\n}\n`, { files: {}, seed: 1 });

describe("print and printf", () => {
  it("keeps text without an end of line for the next print", () => {
    expect(play("print('a')\nprint('b')\nprintln('c')\nprint('d')").stdout).toEqual(["abc", "d"]);
  });

  it("formats with the locale-free conversions", () => {
    expect(play("printf('%5s|%-3s|%03d%n', 'a', 'b', 7)").stdout).toEqual(["    a|b  |007"]);
  });

  it("refuses what depends on the locale, a missing argument errors like Java", () => {
    expect(play("printf('%.1f', 2.5)").error?.kind).toBe("unsupported");
    expect(play("printf('%s %s', 'a')").error?.message).toContain("Format specifier '%s'");
    expect(play("printf('%s', [a: 1])").error?.kind).toBe("unsupported");
  });
});

describe("instanceof", () => {
  it("tests the supported types", () => {
    expect(play("println(5 instanceof Integer)\nprintln(1.5 instanceof Integer)\nprintln([1] instanceof Map)\nprintln(null instanceof Object)").stdout).toEqual(["true", "false", "false", "false"]);
  });

  it("refuses String, which a GString is not", () => {
    expect(play("println('a' instanceof String)").error?.kind).toBe("unsupported");
  });

  it("filters a channel by type, and refuses String there too", () => {
    expect(play("channel.of(1, [2], 3).filter(Integer).view()").stdout.sort()).toEqual(["1", "3"]);
    expect(play("channel.of(1, 'a').filter(String).view()").error?.kind).toBe("unsupported");
  });
});

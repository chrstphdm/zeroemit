import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const play = (body: string) => run(`workflow {\n${body}\n}\n`, { files: {}, seed: 1 });

describe("list mutators", () => {
  it("fails like Java out of the bounds", () => {
    expect(play("def l = [1, 2, 3]\nl.remove(5)").error?.message).toContain("Index 5 out of bounds for length 3");
    expect(play("def l = [1, 2, 3]\nl.add(5, 1)").error?.message).toContain("Index: 5, Size: 3");
    expect(play("def l = []\nl.pop()").error?.message).toContain("Cannot pop() an empty List");
  });

  it("removes by index for an integer and by value for a string", () => {
    expect(play("def l = [10, 20, 30]\nprintln(l.remove(1))\nprintln(l)").stdout).toEqual(["20", "[10, 30]"]);
    expect(play("def l = ['a', 'b']\nprintln(l.remove('b'))\nprintln(l)").stdout).toEqual(["true", "[a]"]);
  });

  it("refuses the result of collect, whose type is not a plain list", () => {
    expect(play("channel.of(1).collect().view { l -> l.add(2) }").error?.kind).toBe("unsupported");
  });
});

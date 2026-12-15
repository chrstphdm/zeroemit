import { describe, expect, it } from "vitest";
import { run } from "./run.js";

const workflow = (body: string): string => `workflow {\n${body}\n}\n`;
const lines = (body: string, seed = 0) => run(workflow(body), { seed });
const refused = (body: string) => lines(body).error?.kind;

describe("channel operators (family 8, #137)", () => {
  it("refuses what the probe showed to hang or to be unreproducible", () => {
    expect(lines("    channel.of(1, 2).take(0).view()").error?.message).toContain("never completes");
    expect(lines("    channel.of(1, 2).randomSample(1).view()").error?.message).toContain("seed");
  });

  it("refuses the forms it did not verify, with a message", () => {
    for (const body of [
      "channel.of(1, 2).buffer(2).view()",
      "channel.of(1, 2, 3).buffer(size: 2, skip: 1).view()",
      "channel.of(1, 2).flatMap { x -> [a: x] }.view()",
      "channel.of(1, 'a').toSortedList().view()",
      "channel.of(1, 'a').min().view()",
      "channel.of(1, 2).ifEmpty(null).view()",
      "channel.empty().reduce { a, b -> a + b }.view()",
      "channel.of(1, 2).first(2).view()",
      "channel.of(1, 2).sum { x, y -> x }.view()",
      "channel.of(1, 2).collectFile(name: 'x.txt').view()",
      "channel.of('a', 'b').sum().view()",
    ]) {
      expect(refused(`    ${body}`), body).toBe("unsupported");
    }
  });

  it("does not allow these operators on a value channel", () => {
    expect(refused("    channel.of(1, 2).first().take(1).view()")).toBe("unsupported");
    expect(refused("    channel.of(1, 2).first().reduce { a, b -> a + b }.view()")).toBe("unsupported");
  });

  it("names the channel of set and tap, and refuses other closures", () => {
    expect(lines("    channel.of(1, 2).set { nums }\n    nums.view()").stdout).toEqual(["1", "2"]);
    expect(refused("    channel.of(1).set { x -> x }")).toBe("unsupported");
  });

  it("gives the same sample for the same seed, whatever the scheduling seed", () => {
    const body = "    channel.of(1, 2, 3, 4, 5, 6).randomSample(3, 7).toList().view()";
    expect(lines(body, 1).stdout).toEqual(["[1, 2, 4]"]);
    expect(lines(body, 99).stdout).toEqual(["[1, 2, 4]"]);
  });

  it("emits ifEmpty's closure result only when the input is empty", () => {
    expect(lines("    channel.empty().ifEmpty { 1 + 1 }.view()").stdout).toEqual(["2"]);
    expect(lines("    channel.of(5).ifEmpty { 1 / 0 }.view()").stdout).toEqual(["5"]);
  });
});

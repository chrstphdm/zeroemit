import { describe, expect, it } from "vitest";
import { LEVEL_FORMAT_VERSION } from "./index.js";

describe("levels package", () => {
  it("exposes a format version", () => {
    expect(LEVEL_FORMAT_VERSION).toBe(0);
  });
});

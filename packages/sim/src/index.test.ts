import { describe, expect, it } from "vitest";
import { SIM_VERSION } from "./index.js";

describe("sim package", () => {
  it("exposes a version", () => {
    expect(SIM_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

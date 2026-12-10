import { describe, expect, it } from "vitest";
import { emptyProgress, localScore, mergeProgress, parseProgress, type Progress } from "./progress.js";

describe("progress", () => {
  it("scores a success after the hints shown, -5, -10 and -20 %", () => {
    expect([0, 1, 2, 3, 4].map(localScore)).toEqual([100, 95, 85, 65, 65]);
  });

  it("accepts the CLI's state.json as it is", () => {
    const cli = { format: 1, lang: "fr", packs: ["/p"], exercises: { "core/a": { dir: "exercises/a", done: true, hints: 2 } } };
    expect(parseProgress(cli)).toEqual({ ok: true, progress: cli });
  });

  it("refuses a newer format with its own reason, and unknown fields", () => {
    expect(parseProgress({ ...emptyProgress("en"), format: 2 })).toMatchObject({ ok: false, reason: "format-newer" });
    expect(parseProgress({ ...emptyProgress("en"), extra: 1 })).toMatchObject({ ok: false, reason: "invalid" });
    const badHints = { ...emptyProgress("en"), exercises: { "core/a": { done: false, hints: 4 } } };
    expect(parseProgress(badHints)).toMatchObject({ ok: false, detail: "core/a.hints: not an integer from 0 to 3" });
  });

  it("merges level by level: done if either, the most hints, the best run, the newer draft", () => {
    const older: Progress = {
      ...emptyProgress("fr"),
      exercises: {
        "core/a": { done: true, hints: 2, draft: "old", best: { code: "x", seed: 0, score: 85 } },
        "core/b": { done: false, hints: 0 },
      },
    };
    const newer: Progress = {
      ...emptyProgress("en"),
      exercises: { "core/a": { done: false, hints: 1, draft: "new", best: { code: "y", seed: 1, score: 65 } } },
    };
    const merged = mergeProgress(older, newer);
    expect(merged.lang).toBe("en");
    expect(merged.exercises["core/a"]).toEqual({ done: true, hints: 2, draft: "new", best: { code: "x", seed: 0, score: 85 } });
    expect(merged.exercises["core/b"]).toEqual({ done: false, hints: 0 });
  });
});

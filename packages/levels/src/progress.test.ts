import { describe, expect, it } from "vitest";
import { certifiedCount, emptyProgress, exportProgress, localScore, mergeImported, mergeProgress, parseProgress, type Progress } from "./progress.js";

describe("progress", () => {
  it("scores a success after the hints shown, -5, -10 and -20 %", () => {
    expect([0, 1, 2, 3, 4].map(localScore)).toEqual([100, 95, 85, 65, 65]);
  });

  it("keeps the zero-point solution flag across export, import and merges without losing an earlier best", () => {
    const best = { code: "my answer", seed: 1, score: 95 };
    const earned: Progress = { ...emptyProgress("fr"), exercises: { "core/a": { done: true, hints: 1, best } } };
    const helped: Progress = {
      ...emptyProgress("fr"),
      exercises: { "core/a": { done: true, hints: 0, solutionUsed: true, best: { code: "answer", seed: 0, score: 0 } } },
    };
    const raw = JSON.parse(JSON.stringify(exportProgress(helped, "0.0.0", new Date())));
    expect(parseProgress(raw)).toEqual({ ok: true, progress: helped });
    for (const merged of [mergeProgress(earned, helped), mergeProgress(helped, earned)]) {
      expect(merged.exercises["core/a"]).toMatchObject({ done: true, hints: 1, solutionUsed: true, best });
    }
    raw.exercises["core/a"].solutionUsed = "false";
    expect(parseProgress(raw)).toMatchObject({ ok: false, detail: "core/a.solutionUsed: not a boolean" });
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

  it("takes the drafts of an import from the side written last, and reads its own export back", () => {
    const local: Progress = { ...emptyProgress("fr"), saved: "2026-12-10T10:00:00.000Z", exercises: { "core/a": { done: true, hints: 1, draft: "here" } } };
    const file: Progress = { ...emptyProgress("en"), saved: "2026-12-11T10:00:00.000Z", exercises: { "core/a": { done: false, hints: 0, draft: "there" } } };
    expect(mergeImported(local, file).exercises["core/a"]).toEqual({ done: true, hints: 1, draft: "there" });
    expect(mergeImported({ ...local, saved: "2026-12-12T10:00:00.000Z" }, file).exercises["core/a"]!.draft).toBe("here");
    const { saved: _saved, ...undated } = file;
    expect(mergeImported(local, undated).exercises["core/a"]!.draft).toBe("here");

    const exported = exportProgress(local, "0.1.0", new Date("2026-12-11T12:00:00.000Z"));
    expect(exported).toMatchObject({ exported: "2026-12-11T12:00:00.000Z", game: "0.1.0" });
    expect(parseProgress(JSON.parse(JSON.stringify(exported)))).toEqual({ ok: true, progress: local });
    expect(certifiedCount(local)).toBe(1);
    expect(parseProgress({ ...local, saved: "yesterday" })).toMatchObject({ ok: false, detail: "saved: not a date" });
  });
});

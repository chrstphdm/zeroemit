import { expect, it } from "vitest";
import { barSamples, renderBar, sampleRate, themes } from "./score-music.js";

it("scores the six playable acts with original, seamless loops and headroom", () => {
  expect([...themes.keys()]).toEqual([1, 2, 3, 4, 5, 8]);
  const melodies = new Set<string>();
  for (const theme of themes.values()) {
    expect(theme.chords).toMatch(/^[1-7]{16}$/);
    expect(theme.phrases).toHaveLength(16);
    melodies.add(theme.phrases.join(""));
    const size = barSamples(theme);
    expect(Math.abs(size / sampleRate - 240 / theme.bpm)).toBeLessThan(1 / sampleRate);
    for (const [bar, notes] of theme.phrases.entries()) {
      expect(notes).toMatch(/^[1-9a-e_.]{8}$/);
      const samples = renderBar(theme, bar);
      expect(samples.length).toBe(size);
      expect(samples[0]).toBe(0);
      expect(samples.at(-1)).toBe(0);
      let peak = 0;
      for (const value of samples) peak = Math.max(peak, Math.abs(value));
      expect(peak).toBeGreaterThan(.1);
      expect(peak).toBeLessThan(.95);
    }
  }
  expect(melodies.size).toBe(themes.size);
});

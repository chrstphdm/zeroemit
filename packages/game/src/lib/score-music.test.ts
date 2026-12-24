import { expect, it } from "vitest";
import { themes } from "./score-music.js";

it("ships a distinct bilingual track for each playable act", () => {
  expect([...themes.keys()]).toEqual([1, 2, 3, 4, 5, 8]);
  const tracks = [...themes.values()];
  expect(new Set(tracks.map(track => track.url)).size).toBe(tracks.length);
  for (const [act, track] of themes) {
    expect(track.url).toContain(`act-${act}.mp3`);
    expect(track.title.fr.trim()).toBeTruthy();
    expect(track.title.en.trim()).toBeTruthy();
  }
});

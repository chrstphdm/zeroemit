import valley from "../art/valley.webp";
import survey from "../art/survey.webp";
import sieve from "../art/sieve.webp";
import dispatched from "../art/dispatched.png";
import workshop from "../art/workshop.png";

export const illustrations = new Map([
  ["valley", valley],
  ["bank", valley],
  ["survey", survey],
  ["factory", valley],
  ["sieve", sieve],
  ["workshop", workshop],
]);

// These illustrations are moments in the story, independent of the run trace.
export function briefingArt(act: number, id: string) {
  if (id === "a-tile-reading") return { src: workshop, pixelated: true };
  if (id === "two-station-slots") return { src: dispatched, pixelated: true };
  const src = act === 1 || act === 3 ? survey : act === 2 || act === 8 ? valley : sieve;
  return { src, pixelated: false };
}

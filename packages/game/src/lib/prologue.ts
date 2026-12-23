import valley from "../art/valley.webp";
import survey from "../art/survey.webp";
import sieve from "../art/sieve.webp";
import bridge from "../art/jetty.png";
import racks from "../art/survey-racks.png";
import willow from "../art/willow.png";
import workshop from "../art/workshop.png";

export const illustrations = new Map([
  ["valley", valley],
  ["bank", bridge],
  ["survey", survey],
  ["factory", valley],
  ["sieve", sieve],
  ["workshop", workshop],
  ["tile", survey],
]);

// These illustrations are moments in the story, independent of the run trace.
export function briefingArt(act: number, id: string) {
  if (id === "a-tile-reading") return { src: workshop, pixelated: true };
  if (id === "bridge-evidence") return { src: racks, pixelated: true };
  if (id === "drone-transect") return { src: willow, pixelated: true };
  if (id === "mill-dispatch" || id === "metadata-travels" || id === "two-station-slots") return { jetty: true, sailing: id === "two-station-slots" };
  const src = act === 1 || act === 3 ? survey : act === 2 || act === 8 ? valley : sieve;
  return { src, pixelated: false };
}

import valley from "../art/valley.webp";
import survey from "../art/survey.webp";
import sieve from "../art/sieve.webp";

export const illustrations = new Map([
  ["valley", valley],
  ["bank", valley],
  ["survey", survey],
  ["factory", valley],
  ["sieve", sieve],
]);

export function actArt(act: number): string {
  return act === 1 || act === 3 ? survey : act === 2 || act === 8 ? valley : sieve;
}

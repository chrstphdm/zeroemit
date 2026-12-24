import act1 from "../music/act-1.mp3";
import act2 from "../music/act-2.mp3";
import act3 from "../music/act-3.mp3";
import act4 from "../music/act-4.mp3";
import act5 from "../music/act-5.mp3";
import act8 from "../music/act-8.mp3";

interface Theme {
  title: { fr: string; en: string };
  url: string;
}

// Vite fingerprints these files and includes them in the offline installation.
export const themes: ReadonlyMap<number, Theme> = new Map([
  [1, { url: act1, title: { fr: "Bateaux de liège", en: "Cork boats" } }],
  [2, { url: act2, title: { fr: "Le fil de l’eau", en: "Downstream" } }],
  [3, { url: act3, title: { fr: "La vanne du bief", en: "Sluice gate" } }],
  [4, { url: act4, title: { fr: "Deux coques orange", en: "Twin orange hulls" } }],
  [5, { url: act5, title: { fr: "La roue du moulin", en: "Mill wheel" } }],
  [8, { url: act8, title: { fr: "Retour sous le pont", en: "Back under the bridge" } }],
]);

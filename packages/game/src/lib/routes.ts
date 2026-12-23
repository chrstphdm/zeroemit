/** Places on the same survey sheet (800 × 500), independent of the tile IDs
 * that are reused in different sets of readings. A new act picks up at the
 * last stop of the previous itinerary. */
type Place = { x: number; y: number; fr: string; en: string };
const place = (x: number, y: number, fr: string, en: string): Place => ({ x, y, fr, en });
const office = place(92, 293, "Poste de Rachel", "Rachel’s office");
const crossing = place(298, 187, "Pont ouest", "West bridgehead");
const bridge = place(348, 230, "Pont des ateliers", "Workshop bridge");
export const confluence = place(230, 355, "Confluent des deux bras", "River fork");
const mill = place(188, 425, "Marches du moulin", "Mill steps");
const plant = place(528, 272, "Station de traitement", "Treatment plant");

export const routes: Readonly<Record<string, Place>> = {
  "a-tile-reading": place(191, 131, "Cour de l’ancien dépôt", "Old depot yard"),
  "pollutants-map": place(258, 105, "Canal de rejet", "Outfall"),
  "is-it-polluted": place(332, 149, "Grève de sable", "Sandy shore"),
  "total-pollution": place(257, 216, "Berge basse", "Lower bank"),
  "sort-the-plot": place(179, 260, "Limite des parcelles", "Plot boundary"),
  "the-old-notebook": office,
  "one-then-fifty": office,
  "the-mission-list": place(181, 290, "Sentier du verger", "Orchard path"),
  "id-and-zone": place(241, 238, "Borne du méandre", "River marker"),
  "before-and-after": place(229, 153, "Poste amont", "Upstream post"),
  "two-teams": crossing,
  "skip-clean-tiles": crossing,
  "the-mission-sheet": place(254, 143, "Relais des équipes", "Crew post"),
  "one-pipe-per-pollutant": place(170, 197, "Fossé des cuves", "Tank ditch"),
  "the-land-register": place(91, 248, "Bureau du cadastre", "Land registry"),
  "one-barrier-per-zone": place(158, 304, "Enclos du verger", "Orchard fence"),
  "the-workshop-catalogue": place(235, 220, "Magasin de matériel", "Equipment store"),
  "the-plot-report": bridge,
  "first-treatment": bridge,
  "metadata-travels": place(441, 195, "Tamis de la rive est", "East bank sieve"),
  "two-station-slots": place(487, 70, "Quai de chargement", "Loading dock"),
  "separate-residue": place(620, 104, "Séparateur", "Separator"),
  "braid-enough": place(697, 214, "Atelier de tressage", "Braiding shed"),
  "share-the-culture": place(700, 300, "Serre", "Greenhouse"),
  "inspect-task-work": place(595, 254, "Local technique", "Service room"),
  "choose-treatment": plant,
  "close-the-chain": plant,
  "gather-the-booms": place(578, 344, "Entrée du dépôt des résidus", "Residue depot gate"),
  "sieve-on-demand": place(380, 398, "Route des berges", "River road"),
  "share-the-sieve": place(269, 342, "Embarcadère du bac", "Ferry landing"),
  "zero-emit-valley": place(256, 422, "Passerelle des roseaux", "Reed bed footbridge"),
  "mill-dispatch": mill,
  "regional-queue": mill,
  "retry-upstream": place(238, 280, "Saule du bras ouest", "West branch willow"),
  "station-resources": confluence,
  "three-slots": bridge,
  "bridge-survey": place(400, 171, "Rive amont du pont", "Upstream of the bridge"),
};

export const landmarks = [
  place(121, 171, "Ancien dépôt", "Old depot"),
  place(130, 371, "Poste de relevés", "Survey office"),
  place(538, 191, "Les ateliers", "Workshops"),
  place(447, 345, "Les bassins", "Settling tanks"),
  place(655, 397, "Dépôt des résidus", "Residue depot"),
];

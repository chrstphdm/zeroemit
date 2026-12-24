import { tileJson } from "@zeroemit/levels";
import type { RunResult } from "@zeroemit/sim";

type Survey = { files: Record<string, string>; expected: string[]; ordered?: boolean };

const csv = (...rows: string[]) => rows.join("\n") + "\n";

const mission = { "map/mission.csv": csv("tile,zone,priority", "A02,A,medium", "A03,A,high", "B01,B,low", "B02,B,high") };
const plasticOnly = tileJson({ tile: "B02", zone: "B", terrain: "marsh", pollutants: { plastics: 6 } });
const sample = (tile: string, oil: number) => tileJson({ tile, zone: tile[0]!, terrain: "sand", pollutants: { oil } });

// Independent surveys exercise the same workflow without changing the visible files.
const surveys = new Map<string, Survey>([
  ["one-then-fifty", {
    files: { "map/tiles/README.txt": "Field notes" },
    expected: ["A01", "A02", "A03", "A04", "B01", "B02", "B03", "B04"].map(id => `map/tiles/${id}.json`),
  }],
  ["id-and-zone", {
    files: { "map/tiles/E02.json": sample("E02", 4) },
    expected: ["C01", "C02", "D01", "D02", "E01", "E02"].map(id => `${id} in zone ${id[0]}`),
  }],
  ["before-and-after", {
    files: { "map/pairs/B02_after.json": sample("B02", 6) },
    expected: ["A01", "A02", "B01", "B02"].map(id => `${id}: before ${id}_before.json, after ${id}_after.json`),
  }],
  ["two-teams", {
    files: { "map/tiles/B04.json": sample("B04", 5) },
    expected: ["A01", "A02", "A03", "B01", "B02", "B03", "B04"].map(id => `${id} (zone ${id[0]})`),
  }],
  ["skip-clean-tiles", {
    files: { "map/tiles/A01.json": sample("A01", 10), "map/tiles/B02.json": sample("B02", 11) },
    expected: ["A03: 12", "B01: 25", "B02: 11", "B03: 24"],
  }],
  ["the-mission-sheet", {
    files: mission, ordered: true,
    expected: ["A02 (zone A, medium): A02.json", "A03 (zone A, high): A03.json", "B01 (zone B, low): B01.json", "B02 (zone B, high): B02.json"],
  }],
  ["one-pipe-per-pollutant", {
    // A recorded zero belongs to the oil branch. Also change which tiles were tested.
    files: { ...mission, "map/tiles/A02.json": sample("A02", 0), "map/tiles/B02.json": plasticOnly },
    expected: ["oil: A02 (A02.json)", "other: A03 (A03.json)", "other: B01 (B01.json)", "other: B02 (B02.json)"],
  }],
  ["the-land-register", {
    files: { ...mission, "map/cadastre.csv": csv("tile,terrain", "B02,marsh", "A02,clay", "A03,rock", "B01,clay", "A01,sand") },
    expected: ["A02: zone A, terrain clay (A02.json)", "A03: zone A, terrain rock (A03.json)",
      "B01: zone B, terrain clay (B01.json)", "B02: zone B, terrain marsh (B02.json)"],
  }],
  ["one-barrier-per-zone", {
    files: { "map/mission.csv": csv("tile,zone,priority", "A01,A,high", "B01,B,low", "B02,B,high", "B03,B,medium") },
    expected: ["Zone A: [A01]", "Zone B: [B01, B02, B03]"],
  }],
  ["the-workshop-catalogue", {
    files: {
      ...mission,
      "map/tiles/A03.json": sample("A03", 18),
      "map/tiles/B02.json": plasticOnly,
      "map/agents.csv": csv("agent,target,prep", "oyster_mushroom,soaked_booms,slow", "oil_bacteria,oil,slow",
        "metal_bacteria,metals,medium", "hair_boom,oil,fast", "hyperaccumulator,metals,very_slow"),
    },
    expected: ["A03 with hair_boom", "A03 with oil_bacteria"],
  }],
  ["the-plot-report", {
    files: {
      ...mission,
      "map/tiles/A03.json": tileJson({ tile: "A03", zone: "A", terrain: "rock", pollutants: { metals: 12, forever: 4 } }),
    },
    expected: ["[[A02, 4], [A03, 16], [B01, 25], [B02, 6]]"],
  }],
  ["share-the-sieve", {
    files: {
      "map/tiles/B01.json": tileJson({ tile: "B01", zone: "B", terrain: "sand", pollutants: { plastics: 40 } }),
      "map/tiles/B03.json": tileJson({ tile: "B03", zone: "B", terrain: "sand", pollutants: { plastics: 80 } }),
    },
    expected: ["B01: 4", "B02: 6", "B03: 8"],
  }],
  ["beach-readings", {
    files: {
      "map/beaches.csv": csv("tile,plastics,forever", "K03,8,11", "K01,4,0", "K06,5,8", "K04,6,12", "K05,9,10", "K02,3,7"),
    },
    expected: ["K01: 0", "K02: 7", "K03: 11", "K04: 12", "K05: 10", "K06: 8"],
  }],
  ["fork-survey", {
    files: {
      "map/branches.csv": csv("tile,branch", "L03,east", "L05,west", "L01,east", "L06,east", "L02,west", "L04,west"),
      "map/samples.csv": csv("tile,forever", "L04,8", "L06,15", "L02,17", "L01,22", "L03,10", "L05,14"),
    },
    expected: ["[L01, east, 22]", "[L02, west, 17]", "[L03, east, 10]", "[L04, west, 8]", "[L05, west, 14]", "[L06, east, 15]"],
  }],
  ["willow-sample", {
    files: {
      "map/tiles/M01.json": tileJson({ tile: "M01", zone: "M", terrain: "sand", pollutants: { plastics: 60, forever: 19 } }),
    },
    expected: ["M01: plastics=6, forever=19"],
  }],
  ["drone-transect", {
    files: {
      // Numeric and textual order disagree in both directions. Equal readings are not records.
      "map/drone.csv": csv("tile,forever,previousMax", "N01,9,10", "N02,10,9", "N03,10,10", "N04,8,7", "N05,11,12", "N06,45,45"),
    },
    expected: ["N02: 10", "N04: 8"],
  }],
  ["bridge-evidence", {
    files: {
      // Unequal groups, with repeated readings and a different order in the lab log.
      "map/bottles.csv": csv(
        "bottle,side", "P01,upstream", "P04,downstream", "P02,upstream", "P06,upstream", "P05,upstream", "P03,downstream",
      ),
      "map/lab.csv": csv("bottle,forever", "P02,15", "P01,9", "P03,10", "P06,15", "P04,8", "P05,23"),
    },
    expected: ["downstream: 2 (8..10)", "upstream: 4 (9..23)"],
  }],
]);

export function checkInvestigation(
  id: string,
  files: Readonly<Record<string, string>>,
  execute: (files: Record<string, string>) => RunResult,
  verify?: (result: RunResult) => boolean,
): boolean {
  const survey = surveys.get(id);
  if (!survey) return false;
  const result = execute({ ...files, ...survey.files });
  if (result.status !== "success" || result.viewLines.length !== survey.expected.length) return false;
  if (verify && !verify(result)) return false;
  if (survey.ordered) return survey.expected.every((line, i) => line === result.viewLines[i]);
  const actual = [...result.viewLines].sort();
  return [...survey.expected].sort().every((line, i) => line === actual[i]);
}

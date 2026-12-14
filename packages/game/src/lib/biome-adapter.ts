/** Zero Emit owns this mapping. No renderer or gameplay dependency. */
import { POLLUTANTS, TERRAINS, type Lang, type LevelMap, type Pollutant, type Terrain, type Tile } from "@zeroemit/levels";
import { POLLUTANT_NAMES, TERRAIN_NAMES } from "./i18n.js";

// These are reference-art slots, not a conversion of substrate or chemistry.
const terrainArt = {
  sand: "sol", clay: "sol", rock: "sol", marsh: "lac", urban: "sol",
} as const satisfies Record<Terrain, string>;
const layerArt = {
  oil: { sprite: "hydrocarbures", color: "#30334a", ambient: true },
  metals: { sprite: "metaux", color: "#c8612b", ambient: true },
  plastics: { sprite: "microplastiques", color: "#f38cc9" },
  solvents: { sprite: "solvants", color: "#b66cf4" },
  forever: { sprite: "pfas", color: "#c4f9ef", ambient: true },
} as const satisfies Record<Pollutant, {sprite:string;color:string;ambient?:boolean}>;
// No markerDensity "sparse": every polluted tile shows its own stain (docs/13, ADR 0024 amendment).

/** Structural contract; actual package types are checked separately against a pinned build. */
export function plotCatalog(lang: Lang) {
  return {
    defaultBiome: "sand",
    biomes: Object.fromEntries(TERRAINS.map(terrain => [terrain, {label:TERRAIN_NAMES[terrain][lang],sprite:terrainArt[terrain]}])),
    layers: Object.fromEntries(POLLUTANTS.map(p => [p,{label:POLLUTANT_NAMES[p][lang],...layerArt[p]}])),
    objects: {},
  };
}
/**
 * labels false: the host draws tile identifiers (accessible, crisp, our type).
 * surfaceTint off: the top face keeps its terrain; stains alone carry pollution.
 */
export const PLOT_OPTIONS = {
  layerStyle: "zones", lod: "auto", lodAggregate: "presence",
  labels: false, surfaceTint: "off", ambientEffects: false, grid: true,
} as const;

export interface PlotCell {
  readonly x: number;
  readonly y: number;
  readonly biome: Terrain;
  readonly layers: Readonly<Partial<Record<Pollutant,number>>>;
  readonly label: string;
  readonly highlight: boolean;
  /** "compact": a ground decal under the stains, the same whether the tile is polluted or not. */
  readonly decoration: "none" | "compact";
}
export interface PlotScene {
  readonly width: number;
  readonly height: number;
  readonly shape: readonly string[];
  readonly cells: readonly PlotCell[];
  readonly label: string;
  readonly seed: number;
}
export interface PlotProjection {
  readonly scene: PlotScene;
  readonly threshold: number;
  /** Text/keyboard details belong to the host, not to the sprite catalogue. */
  readonly tiles: readonly Tile[];
  readonly zones: readonly string[];
  readonly firstColumn: 0 | 1;
}
type PlotInput = {readonly tiles: readonly Tile[];readonly threshold: LevelMap["threshold"]};
/**
 * decor: draw the Zero Emit terrain decor (ADR 0021, 2026-12-14 amendment). Only with
 * substrateCatalog and its pack: the reference art would put grey rocks over the stains.
 */
export interface PlotDisplay {readonly decor?: boolean}

/**
 * Rows are sorted existing zones, columns are tile numbers; holes are retained.
 * The current format permits A00; reserve column zero when present.
 * Values are observed inputs. No inference from output, success or threshold.
 */
export function projectPlot(map: PlotInput, lit: ReadonlySet<string> = new Set(), label = "Zero Emit", display: PlotDisplay = {}): PlotProjection {
  if(!map.tiles.length) throw new RangeError("Cannot display an empty plot");
  if(!Number.isFinite(map.threshold)||map.threshold<=0) throw new RangeError("Invalid plot threshold");
  const tiles = structuredClone([...map.tiles]);
  const seen = new Set<string>();
  for(const tile of tiles) {
    if(!/^[A-Z][0-9]{2}$/.test(tile.tile)||tile.zone!==tile.tile[0]||seen.has(tile.tile)) throw new Error("Invalid or duplicate tile: "+tile.tile);
    seen.add(tile.tile);
    if(!TERRAINS.includes(tile.terrain)) throw new Error("Unknown terrain: "+tile.terrain);
    for(const [key,value] of Object.entries(tile.pollutants)) {
      if(!POLLUTANTS.includes(key as Pollutant)||!Number.isSafeInteger(value)||value<0) throw new Error("Unsupported layer value: "+tile.tile+"/"+key);
    }
  }
  const zones=[...new Set(tiles.map(t=>t.zone))].sort();
  const firstColumn=tiles.some(t=>t.tile.endsWith("00"))?0:1;
  const width=Math.max(...tiles.map(t=>Number(t.tile.slice(1))))-firstColumn+1;
  const height=zones.length;
  const mask=Array.from({length:height},()=>Array<string>(width).fill("0"));
  const cells:PlotCell[]=tiles.map<PlotCell>(tile=>{
    const x=Number(tile.tile.slice(1))-firstColumn,y=zones.indexOf(tile.zone);
    mask[y]![x]="1";
    const layers:Partial<Record<Pollutant,number>>={};
    for(const p of POLLUTANTS) {
      const value=tile.pollutants[p];
      if(value!==undefined)layers[p]=value;
    }
    return {x,y,biome:tile.terrain,layers,label:tile.tile,highlight:lit.has(tile.tile),decoration:display.decor===true?"compact":"none"};
  }).sort((a,b)=>a.y-b.y||a.x-b.x);
  return {scene:{width,height,shape:mask.map(row=>row.join("")),cells,label,seed:42},threshold:map.threshold,tiles:tiles.sort((a,b)=>a.tile.localeCompare(b.tile)),zones,firstColumn};
}
export function tileAt(plot:PlotProjection,x:number,y:number):Tile|undefined {
  const id=plot.scene.cells.find(c=>c.x===x&&c.y===y)?.label;
  const tile=plot.tiles.find(t=>t.tile===id);
  return tile===undefined?undefined:structuredClone(tile);
}
export type PlotChange =
  | {readonly kind:"replace";readonly scene:PlotScene}
  | {readonly kind:"patch";readonly updates:readonly {readonly op:"replace";readonly cell:PlotCell}[]}
  | {readonly kind:"none"};
/** Topology/identity changes require setScene; values and highlights can use updateCells. */
export function diffPlot(previous:PlotProjection|null,next:PlotProjection):PlotChange {
  const a=previous?.scene,b=next.scene;
  if(!a||a.width!==b.width||a.height!==b.height||a.label!==b.label||a.seed!==b.seed||
    a.shape.some((row,i)=>row!==b.shape[i])||a.cells.length!==b.cells.length||
    a.cells.some((c,i)=>c.label!==b.cells[i]?.label||c.x!==b.cells[i]?.x||c.y!==b.cells[i]?.y))return {kind:"replace",scene:b};
  const updates=b.cells.flatMap((cell,i)=>{
    const old=a.cells[i]!;
    return old.biome!==cell.biome||old.highlight!==cell.highlight||old.decoration!==cell.decoration||
      POLLUTANTS.some(p=>old.layers[p]!==cell.layers[p])?[{op:"replace" as const,cell}]:[];
  });
  return updates.length?{kind:"patch",updates}:{kind:"none"};
}

import { loadPack } from "@zeroemit/levels/node";
import type { Tile } from "@zeroemit/levels";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { diffPlot, plotCatalog, projectPlot, tileAt, PLOT_OPTIONS, type PlotScene } from "./biome-adapter.js";

const tile = (id:string,terrain:Tile["terrain"]="sand",pollutants:Tile["pollutants"]={oil:3}):Tile => ({tile:id,zone:id[0]!,terrain,pollutants});
const sample = {threshold:7,tiles:[tile("C03","rock",{oil:0,metals:7}),tile("A01","marsh",{forever:42}),tile("A03","urban",{plastics:2,solvents:5})]};
const packDir = join(import.meta.dirname,"../../../../levels");

describe("plot projection",()=>{
  it("preserves exact values, logical IDs, sparse columns and sorted zones",()=>{
    const before=structuredClone(sample),p=projectPlot(sample,new Set(["A03","Z99"]));
    expect(p.scene.shape).toEqual(["101","001"]);
    expect(p.zones).toEqual(["A","C"]);
    expect(p.scene.cells.map(c=>[c.label,c.x,c.y,c.biome,c.layers,c.highlight])).toEqual([
      ["A01",0,0,"marsh",{forever:42},false],
      ["A03",2,0,"urban",{plastics:2,solvents:5},true],
      ["C03",2,1,"rock",{oil:0,metals:7},false],
    ]);
    expect(p.threshold).toBe(7);
    expect(tileAt(p,1,0)).toBeUndefined();
    const original=tileAt(p,2,1)!;
    expect(original).toEqual(sample.tiles[0]);
    original.pollutants.oil=17;
    expect(tileAt(p,2,1)?.pollutants.oil).toBe(0);
    expect(sample).toEqual(before);
    expect(projectPlot({...sample,tiles:[...sample.tiles].reverse()},new Set(["A03"]))).toEqual(p);
  });
  it("handles the schema-allowed column zero without losing a tile",()=>{
    const p=projectPlot({threshold:1,tiles:[tile("A00"),tile("B02")]});
    expect(p.firstColumn).toBe(0);expect(p.scene.shape).toEqual(["100","001"]);
  });
  it("rejects ambiguous positions and unsupported values instead of rounding",()=>{
    for(const tiles of [[tile("A01"),tile("A01")],[{...tile("A01"),zone:"B"}],[tile("A01","sand",{oil:Number.MAX_SAFE_INTEGER+1})]]) {
      expect(()=>projectPlot({threshold:1,tiles})).toThrow();
    }
  });
  it("localizes labels without translating identifiers or changing reference-art choices",()=>{
    const fr=plotCatalog("fr"),en=plotCatalog("en");
    expect(Object.keys(fr.biomes)).toEqual(["sand","clay","rock","marsh","urban"]);
    expect(Object.keys(fr.layers)).toEqual(["oil","metals","plastics","solvents","forever"]);
    expect(fr.layers["metals"]?.color).toBe("#a9b5c8");
    expect(fr.layers["oil"]?.label).not.toBe(en.layers["oil"]?.label);
    expect(fr.layers["oil"]?.sprite).toBe(en.layers["oil"]?.sprite);
  });
  it("applies the mock-up presentation settings: host labels, no surface tint, one stain per tile",()=>{
    expect(PLOT_OPTIONS).toMatchObject({labels:false,surfaceTint:"off",ambientEffects:false});
    for(const def of Object.values(plotCatalog("fr").layers)) expect(def).not.toHaveProperty("markerDensity");
  });
  it("only patches explicitly changed values and highlights; never derives treatment",()=>{
    const a=projectPlot(sample);
    expect(diffPlot(null,a)).toEqual({kind:"replace",scene:a.scene});
    expect(diffPlot(a,projectPlot(sample))).toEqual({kind:"none"});
    const b=projectPlot(sample,new Set(["A01"]));
    expect(diffPlot(a,b)).toEqual({kind:"patch",updates:[{op:"replace",cell:b.scene.cells[0]}]});
    const c=projectPlot({...sample,tiles:[...sample.tiles.slice(0,2),tile("A03","urban",{plastics:1,solvents:5})]},new Set(["A01"]));
    expect(diffPlot(b,c)).toEqual({kind:"patch",updates:[{op:"replace",cell:c.scene.cells[1]}]});
    expect(diffPlot(c,projectPlot({...sample,tiles:sample.tiles.slice(0,2)})).kind).toBe("replace");
    expect(diffPlot(a,projectPlot({...sample,threshold:8}))).toEqual({kind:"none"});
  });
  it("draws decor only on request, the same on polluted and clean tiles, and patches the switch",()=>{
    expect(projectPlot(sample).scene.cells.every(c=>c.decoration==="none")).toBe(true);
    const on=projectPlot(sample,new Set(),"Zero Emit",{decor:true});
    expect(on.scene.cells.map(c=>c.decoration)).toEqual(["compact","compact","compact"]);
    const treated=projectPlot({...sample,tiles:sample.tiles.map(t=>({...t,pollutants:{}}))},new Set(),"Zero Emit",{decor:true});
    expect(treated.scene.cells.map(c=>c.decoration)).toEqual(on.scene.cells.map(c=>c.decoration));
    const off=diffPlot(on,projectPlot(sample));
    expect(off.kind).toBe("patch");
    expect(off.kind==="patch"&&off.updates.map(u=>u.cell.decoration)).toEqual(["none","none","none"]);
  });
  it("projects every committed level without changing data",async()=>{
    const loaded=await loadPack(packDir);
    expect(loaded.issues).toEqual([]);
    expect(loaded.levels.length).toBeGreaterThan(0);
    let total=0,max=0;
    for(const {level} of loaded.levels){
      const p=projectPlot(level.map);
      expect(p.scene.cells.length,level.id).toBe(level.map.tiles.length);
      expect(p.scene.shape.join("").replaceAll("0","").length).toBe(level.map.tiles.length);
      for(const cell of p.scene.cells) {
        const original=level.map.tiles.find(t=>t.tile===cell.label)!;
        expect(cell.layers).toEqual(original.pollutants);
        expect(cell.biome).toBe(original.terrain);
      }
      total+=p.scene.cells.length;max=Math.max(max,p.scene.cells.length);
    }
    console.log("Projected "+loaded.levels.length+" committed levels, "+total+" tile occurrences; largest level "+max+" tiles.");
  });
});

const rendererDir=process.env["ZEROEMIT_BIOME_RENDERER_DIR"];
it.runIf(Boolean(rendererDir))("real pinned V6.2 contract: every level is accepted by the renderer",async()=>{
  const require=createRequire(import.meta.url);
  // Public entry point only; no renderer internals or mocks in this check.
  const renderer=require(join(rendererDir!,"dist/index.js")) as {
    API_VERSION:string;
    defineCatalog(catalog:ReturnType<typeof plotCatalog>):unknown;
    inspectScene(scene:PlotScene,options:typeof PLOT_OPTIONS,catalog:unknown):{activeCells:number;cells:{x:number;y:number;label:string;biome:string;layers:unknown}[]};
  };
  expect(renderer.API_VERSION).toBe("6.2.0-alpha.0");
  const loaded=await loadPack(packDir);expect(loaded.issues).toEqual([]);
  const catalog=renderer.defineCatalog(plotCatalog("fr"));
  for(const {level} of loaded.levels){
    const p=projectPlot(level.map,new Set(),"Zero Emit",{decor:true}),view=renderer.inspectScene(p.scene,PLOT_OPTIONS,catalog);
    expect(view.activeCells,level.id).toBe(p.scene.cells.length);
    for(const c of view.cells){
      const original=tileAt(p,c.x,c.y)!;
      expect(c.label).toBe(original.tile);expect(c.biome).toBe(original.terrain);expect(c.layers).toEqual(original.pollutants);
    }
  }
  console.log("Real BiomeRenderer "+renderer.API_VERSION+" accepted "+loaded.levels.length+" committed levels.");
});

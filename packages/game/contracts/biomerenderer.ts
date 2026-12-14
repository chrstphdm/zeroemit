// Compiled against the actual declarations from the pinned BiomeRenderer checkout.
import type { BiomeRenderer, Scene, VisualCatalog, RenderOptions, CellUpdate } from "biomerenderer";
import { plotCatalog, PLOT_OPTIONS, projectPlot, diffPlot, type PlotProjection } from "../src/lib/biome-adapter.js";
import type { LevelMap } from "@zeroemit/levels";

export const catalog:VisualCatalog=plotCatalog("fr");
export const options:RenderOptions=PLOT_OPTIONS;
export function applyPlot(renderer:BiomeRenderer,map:LevelMap,previous:PlotProjection|null){
  const next=projectPlot(map);
  const scene:Scene=next.scene;
  const change=diffPlot(previous,next);
  if(change.kind==="replace")renderer.setScene(scene,options);
  else if(change.kind==="patch"){
    const updates:readonly CellUpdate[]=change.updates;
    renderer.updateCells(updates);
  }
  return next;
}

import { substrateCatalog } from "../src/lib/biome-substrates.js";
export const artCatalog:VisualCatalog=substrateCatalog("fr");

import type { Lang } from "@zeroemit/levels";
import { plotCatalog } from "./biome-adapter.js";

/** Only use with the matching generated Zero Emit substrate pack. */
export function substrateCatalog(lang: Lang) {
  const base=plotCatalog(lang);
  return {...base,biomes:Object.fromEntries(Object.entries(base.biomes).map(([id,def])=>[id,{...def,sprite:"ze-"+id}]))};
}

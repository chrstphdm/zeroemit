import type { Tile } from "@zeroemit/levels";
import { POLLUTANTS } from "@zeroemit/levels";
import { parseReading } from "@zeroemit/stations";
import type { RunResult } from "@zeroemit/sim";

/** Display observed treatment results, not certification or printed text. */
export function projectTreatedTiles(initial:readonly Tile[],run:RunResult):readonly Tile[]{
 if(run.status!=="success"||!run.producedFiles)return initial;
 const byTile=new Map(initial.map(t=>[t.tile,t]));
 const changes=new Map<string,Tile>();
 const seen=new Set<string>();
 for(const file of run.producedFiles){
  if(file.output!==undefined&&file.output!=="treated")continue;
  // This lesson accepts exactly one treatment of an original reading per tile.
  const source=/^\/launch\/map\/tiles\/([A-Z][0-9]{2})\.json$/.exec(file.input);
  if(!source)continue;
  const id=source[1]!,tile=byTile.get(id);
  if(!tile)continue;
  if(seen.has(id)){changes.delete(id);continue;}seen.add(id);
  try{
   const reading=parseReading(file.content);
   if(reading.tile!==tile.tile||reading.zone!==tile.zone||reading.terrain!==tile.terrain)continue;
   const keys=Object.keys(tile.pollutants).sort(),actual=Object.keys(reading.pollutants).sort();
   if(keys.length!==actual.length||keys.some((k,i)=>k!==actual[i]))continue;
   const pollutants:Tile["pollutants"]={};
   let valid=true;
   for(const p of POLLUTANTS)if(Object.hasOwn(tile.pollutants,p)){
    const value=reading.pollutants[p];
    if(value===undefined||value>(tile.pollutants[p]??0)){valid=false;break;}
    pollutants[p]=value;
   }
   if(valid)changes.set(id,{...tile,pollutants});
  }catch{/* malformed outputs cannot change the map */}
 }
 return initial.map(t=>changes.get(t.tile)??t);
}


/** For this separator lesson only: stock from actual named sludge files, not a
 * conversion inferred from the map. No claim about subsequent residue treatment. */
export function projectResidueStock(initial:readonly Tile[],run:RunResult):number|null{
 if(run.status!=="success"||!run.producedFiles)return null;
 const byTile=new Map(initial.map(t=>[t.tile,t])), amounts=new Map<string,number>(),seen=new Set<string>();
 for(const file of run.producedFiles){
  if(file.output!=="residue")continue;
  const source=/^\/launch\/map\/tiles\/([A-Z][0-9]{2})\.json$/.exec(file.input);
  if(!source)continue;
  const id=source[1]!,tile=byTile.get(id);
  if(!tile)continue;
  if(seen.has(id)){amounts.delete(id);continue;}seen.add(id);
  try{
   const reading=parseReading(file.content);
   if(reading.tile!==id||reading.zone!==tile.zone||reading.terrain!==tile.terrain)continue;
   if(Object.keys(reading.pollutants).length!==1||reading.pollutants.sludge===undefined)continue;
   amounts.set(id,reading.pollutants.sludge);
  }catch{/* malformed outputs are not counted */}
 }
 return amounts.size===0?null:[...amounts.values()].reduce((sum,n)=>sum+n,0);
}

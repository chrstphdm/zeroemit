/** Agent commands, separate from the established station command contract.
 * Deterministic game balancing only; not a physical remediation model.
 */
import type { StationIo } from "./command.js";
import { parseReading, readingJson, InvalidReading } from "./treat.js";
export const MAX_BOOMS=64;
export const BOOM_CAPTURE_PERCENT=60;
export const CULTURE_REMOVAL_PERCENT=70;
const safe=(v:string|undefined):v is string=>v!==undefined&&/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(v);
/** Aggregate the whole batch before rounding. The stock has no tile of its own. */
function compostStock(inputs: string[], io: StationIo): string {
  const tiles = new Set<string>();
  let total = 0;
  for (const input of inputs) {
    const raw = io.readFile(input);
    if (raw === null) throw new InvalidReading(`cannot read '${input}'`);
    const { tile, zone, pollutants } = parseReading(raw);
    if (!/^[A-Z][0-9]{2}$/.test(tile) || zone !== tile[0]) {
      throw new InvalidReading(`invalid tile or zone in '${input}'`);
    }
    if (tiles.has(tile)) throw new InvalidReading(`duplicate tile '${tile}'`);
    tiles.add(tile);
    const amount = pollutants.soaked_booms;
    if (amount === undefined || Object.keys(pollutants).length !== 1) {
      throw new InvalidReading(`expected only soaked_booms in '${input}'`);
    }
    total += amount;
    if (!Number.isSafeInteger(total)) throw new InvalidReading("soaked_booms total exceeds the safe integer range");
  }
  const stock = { tiles: [...tiles].sort(), soaked_booms: total, compost: Math.floor(total / 2) };
  return JSON.stringify(stock, null, 2) + "\n";
}

export function runAgent(argv:string[],io:StationIo):number|null{
 const [command,...args]=argv;
 if(!["braid","hair_boom","cultivate","oil_bacteria","oyster_mushroom"].includes(command??""))return null;
 const fail=(message:string,status=2)=>{io.stderr("station: "+message);return status;};
 if(command==="cultivate"){
  const [a,agent,b,out]=args;
  if(args.length!==4||a!=="--agent"||(agent!=="oil_bacteria"&&agent!=="oyster_mushroom")||b!=="--out"||!safe(out))return fail("invalid cultivate arguments");
  io.writeFile(out,JSON.stringify({id:"culture-1",agent},null,2)+"\n");return 0;
 }
 if (command === "oyster_mushroom") {
   const [cultureFlag, culture, outFlag, out, inFlag, ...inputs] = args;
   if (cultureFlag !== "--culture" || culture !== "culture-1" || outFlag !== "--out" || !safe(out) ||
       inFlag !== "--in" || !inputs.length || !inputs.every(safe) ||
       new Set([out, ...inputs]).size !== inputs.length + 1) {
     return fail("invalid oyster_mushroom arguments");
   }
   try {
     const stock = compostStock(inputs, io);
     io.writeFile(out, stock);
     return 0;
   } catch (error) {
     if (!(error instanceof InvalidReading)) throw error;
     return fail(error.message, 3);
   }
 }
 if(command==="oil_bacteria"){
  const [a,input,b,culture,c,out,d,threshold]=args;
  if(args.length!==8||a!=="--in"||!safe(input)||b!=="--culture"||culture!=="culture-1"||c!=="--out"||!safe(out)||input===out||d!=="--threshold"||threshold===undefined||!/^(0|[1-9][0-9]*)$/.test(threshold)||!Number.isSafeInteger(Number(threshold)))return fail("invalid oil_bacteria arguments");
  const raw=io.readFile(input);if(raw===null)return fail("cannot read "+input,3);
  try{
   const reading=parseReading(raw),oil=reading.pollutants.oil??0;
   // Provisional game rule: threshold is a target, never a promise of reaching it.
   const rate=reading.terrain==="marsh"?80:CULTURE_REMOVAL_PERCENT;
   const removed=Math.min(Math.floor(oil*rate/100),Math.max(0,oil-Number(threshold)));
   const pollutants={...reading.pollutants};
   if(Object.hasOwn(pollutants,"oil"))pollutants.oil=oil-removed;
   io.writeFile(out,readingJson({...reading,pollutants}));return 0;
  }catch(e){if(!(e instanceof InvalidReading))throw e;return fail(e.message,3);}
 }
 if(command==="braid"){
  const [a,agent,b,out,c,count]=args;
  if(args.length!==6||a!=="--agent"||agent!=="hair_boom"||b!=="--out"||!safe(out)||c!=="--count"||!count||!/^[1-9][0-9]*$/.test(count))return fail("invalid braid arguments");
  const n=Number(count);
  if(!Number.isSafeInteger(n)||n>MAX_BOOMS)return fail("braid count outside 1.."+MAX_BOOMS);
  io.writeFile(out,JSON.stringify(Array.from({length:n},(_,i)=>"boom-"+(i+1)),null,2)+"\n");
  return 0;
 }
 const [a,input,b,boom,c,out,d,residue]=args;
 if(args.length!==8||a!=="--in"||!safe(input)||b!=="--boom"||!boom||!/^boom-[1-9][0-9]*$/.test(boom)||Number(boom.slice(5))>MAX_BOOMS||c!=="--out"||!safe(out)||d!=="--residue"||!safe(residue)||new Set([input,out,residue]).size!==3)return fail("invalid hair_boom arguments");
 const raw=io.readFile(input);if(raw===null)return fail("cannot read "+input,3);
 try{
  const reading=parseReading(raw),oil=reading.pollutants.oil??0;
  const removed=Math.floor(oil*BOOM_CAPTURE_PERCENT/100);
  const pollutants={...reading.pollutants};
  if(Object.hasOwn(pollutants,"oil"))pollutants.oil=oil-removed;
  io.writeFile(out,readingJson({...reading,pollutants}));
  io.writeFile(residue,readingJson({...reading,pollutants:{soaked_booms:removed}}));
  return 0;
 }catch(e){if(!(e instanceof InvalidReading))throw e;return fail(e.message,3);}
}

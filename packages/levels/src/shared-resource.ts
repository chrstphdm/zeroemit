/** A shared culture must be a single produced resource reused by actual tasks. */
export interface SharedResourceSpec {readonly producer:string;readonly process:string;readonly count:number;readonly threshold:number}
interface SharedFile {readonly process:string;readonly path:string;readonly content:string;readonly item?:number;readonly resource?:{readonly value:string;readonly item:number;readonly mode?:"queue"|"value"};readonly threshold?:{readonly value:number;readonly item:number}}
interface EvidenceTrace {readonly truncated:boolean;readonly graph:{readonly nodes:readonly {id:number;kind:string}[]};readonly events:readonly ({type:string;item?:number;node?:number;parents?:readonly number[];value?:{data:unknown}})[]}
export function checkSharedResource(spec:SharedResourceSpec,files:readonly SharedFile[],trace:EvidenceTrace):{ok:boolean;prepared:number;applied:number}{
 const prep=files.filter(f=>f.process===spec.producer&&f.path.endsWith("/culture.json"));
 const treated=files.filter(f=>f.process===spec.process&&f.path.endsWith("/treated.json"));
 const prepared=prep.length,applied=treated.length,fail={ok:false,prepared,applied};
 if(trace.truncated||prepared!==1||applied!==spec.count||prep[0]?.item===undefined)return fail;
 let culture:unknown;
 try{culture=JSON.parse(prep[0]!.content)?.id;}catch{return fail;}
 const emits=new Map(trace.events.filter(e=>e.type==="emit"&&e.item!==undefined).map(e=>[e.item!,e]));
 const nodes=new Map(trace.graph.nodes.map(n=>[n.id,n.kind]));
 function descended(item:number,root:number,seen=new Set<number>()):boolean{
  if(item===root)return true;if(seen.has(item))return false;seen.add(item);
  return emits.get(item)?.parents?.some(p=>descended(p,root,seen))??false;
 }
 const resources=new Set<number>(),thresholds=new Set<number>();
 for(const f of treated){
  const res=f.resource,t=f.threshold,e=f.item===undefined?undefined:emits.get(f.item);
  if(!res||res.mode!=="value"||res.value!==culture||!t||t.value!==spec.threshold||!e?.parents?.includes(res.item)||!e.parents.includes(t.item))return fail;
  const source=emits.get(res.item),target=emits.get(t.item);
  if(!source||source.value?.data!==culture||nodes.get(source.node!)!=="first"||!descended(res.item,prep[0]!.item!))return fail;
  if(!target||target.value?.data!==spec.threshold||nodes.get(target.node!)!=="value")return fail;
  resources.add(res.item);thresholds.add(t.item);
 }
 return {ok:resources.size===1&&thresholds.size===1,prepared,applied};
}

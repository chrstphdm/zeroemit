/** A link must be an actual input path and a delivered ancestor, not a matching filename. */
export interface TaskLinkSpec {readonly from:string;readonly output:string;readonly to:string;readonly count:number}
interface LinkFile {readonly path:string;readonly input:string;readonly process:string;readonly item?:number;readonly metadata?:Readonly<Record<string,string>>}
interface LinkTrace {readonly truncated:boolean;readonly graph:{readonly nodes:readonly {id:number;kind:string}[];readonly edges:readonly {id:number;to:number;port:number}[]};readonly events:readonly {type:string;node?:number;edge?:number;item?:number;parents?:readonly number[];value?:{data:unknown}}[]}
export function checkTaskLink(spec:TaskLinkSpec,files:readonly LinkFile[],trace:LinkTrace):{ok:boolean;linked:number;expected:number}{
 const source=files.filter(f=>f.process===spec.from&&f.path.split("/").at(-1)===spec.output);
 const downstream=files.filter(f=>f.process===spec.to);
 const paths=new Map(source.map(f=>[f.path,f]));
 const emitted=new Map(trace.events.filter(e=>e.type==="emit"&&e.item!==undefined).map(e=>[e.item!,e]));
 const nodes=new Map(trace.graph.nodes.map(n=>[n.id,n.kind]));
 const inputEdges=new Set(trace.graph.edges.filter(e=>e.port===0&&nodes.get(e.to)===spec.to).map(e=>e.id));
 const deliveries=new Set(trace.events.filter(e=>e.type==="deliver"&&e.edge!==undefined&&inputEdges.has(e.edge)).map(e=>e.item));
 function ancestor(item:number,root:number,seen=new Set<number>()):boolean{
  if(item===root)return true;if(seen.has(item))return false;seen.add(item);
  return emitted.get(item)?.parents?.some(p=>ancestor(p,root,seen))??false;
 }
 function matchesPath(data:unknown,path:string):boolean{
  if(Array.isArray(data))return data.some(v=>matchesPath(v,path));
  if(typeof data!=="object"||data===null||!("path" in data))return false;
  return data.path===path||data.path===path.replace(/^\/launch\//,"");
 }
 const used=new Set<string>();let valid=!trace.truncated&&source.length===spec.count&&paths.size===source.length;
 for(const f of downstream){
  const p=paths.get(f.input),e=f.item===undefined?undefined:emitted.get(f.item);
  const parent=p?.item===undefined?undefined:emitted.get(p.item);
  if(!p||p.item===undefined||!parent||nodes.get(parent.node!)!==spec.from||!matchesPath(parent.value?.data,p.path)||!e||nodes.get(e.node!)!==spec.to||
     !matchesPath(e.value?.data,f.path)||!e.parents?.some(x=>deliveries.has(x)&&ancestor(x,p.item!))){valid=false;continue;}
  if(p.metadata?.id!==f.metadata?.id){valid=false;continue;}
  used.add(p.path);
 }
 // A process may emit two siblings; each source must be used by exactly one
 // task directory, not merely appear once in the union of paths.
 const byInput=new Map<string,Set<string>>();
 for(const f of downstream){const dirs=byInput.get(f.input)??new Set<string>();dirs.add(f.path.split("/").slice(0,-1).join("/"));byInput.set(f.input,dirs);}
 return {ok:valid&&used.size===spec.count&&byInput.size===spec.count&&[...byInput.values()].every(s=>s.size===1),linked:used.size,expected:spec.count};
}

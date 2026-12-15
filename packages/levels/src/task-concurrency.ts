export interface TaskConcurrencySpec {readonly process:string;readonly max_forks:number;readonly completed:number}
export interface TaskScheduleEvidence {readonly process:string;readonly maxForks:number|null;readonly events:readonly {readonly process:string;readonly task:number;readonly phase:"start"|"finish"|"error";readonly active:number}[]}
/** Validate the logical lifecycle, not just a declared directive or a peak counter. */
export function checkTaskConcurrency(spec:TaskConcurrencySpec,schedules:readonly TaskScheduleEvidence[]):{ok:boolean;peak:number;completed:number;limit:number|null}{
 const found=schedules.filter(s=>s.process===spec.process),s=found[0];
 if(found.length!==1||!s)return {ok:false,peak:0,completed:0,limit:null};
 const running=new Set<number>(),seen=new Set<number>();let peak=0,completed=0,valid=true;
 for(const e of s.events){
  if(e.process!==s.process||!Number.isSafeInteger(e.task)||e.task<1)valid=false;
  if(e.phase==="start"){if(seen.has(e.task))valid=false;seen.add(e.task);running.add(e.task);}
  else {if(!running.delete(e.task))valid=false;if(e.phase==="finish")completed++;else valid=false;}
  if(e.active!==running.size)valid=false;
  peak=Math.max(peak,running.size);
  if(s.maxForks!==null&&running.size>s.maxForks)valid=false;
 }
 return {ok:valid&&running.size===0&&s.maxForks===spec.max_forks&&peak<=spec.max_forks&&completed===spec.completed,peak,completed,limit:s.maxForks};
}

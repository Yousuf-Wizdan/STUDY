import type { Session, Settings, Task } from './model'
import { datePlus, daysBetween, split } from './time'
export function tasksOn(tasks:Task[],date:string):Task[]{
  const ids=new Set(tasks.map(t=>t.id))
  return tasks.flatMap<Task>(task=>{
    if(task.date===date)return task.notes==='Skipped occurrence'?[]:[task]
    const offset=daysBetween(task.date,date)
    if(offset<1||task.repeat==='None'||(task.repeat==='Weekly'&&offset%7))return []
    const id=task.id.slice(0,60)+'@'+date
    return ids.has(id)?[]:[{...task,id,date,repeat:'None',done:false}]
  }).sort((a,b)=>a.start-b.start)
}
export function summarize(sessions:Session[],tasks:Task[],settings:Settings,start:string,end:string,subject:string,category:string){
  const span=Math.max(0,Math.min(3660,daysBetween(start,end)+1))
  const timeline=split(sessions.filter(s=>(!subject||s.subjectId===subject)&&(!category||s.category===category)),settings)
  const buckets=new Map<string,{study:number;breaks:number;longest:number}>()
  for(const s of timeline){
    const bucket=buckets.get(s.date)??{study:0,breaks:0,longest:0}
    if(s.session.kind==='break')bucket.breaks+=s.ms
    else{bucket.study+=s.ms;bucket.longest=Math.max(bucket.longest,s.ms)}
    buckets.set(s.date,bucket)
  }
  let cumulative=0
  const days=Array.from({length:span},(_,index)=>{
    const date=datePlus(start,index)
    const bucket=buckets.get(date)??{study:0,breaks:0,longest:0}
    const plan=tasksOn(tasks,date).filter(t=>!subject||t.subjectId===subject).reduce((n,t)=>n+t.duration*60000,0)
    cumulative+=bucket.study
    return {date,...bucket,plan,cumulative,goal:settings.daily?bucket.study/(settings.daily*60000)*100:null}
  })
  return {days,timeline,buckets}
}


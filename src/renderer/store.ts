import { create } from 'zustand'
import type { Command, Desktop, Snapshot, Start, Subject, Task } from '../shared/model'
import { studyDay } from '../shared/time'
declare global {interface Window{studyline:Desktop}}
export const pages=['Today','Planner','Progress','Analytics','Syllabus','Mock tests','Study Groups','Leaderboard','Focus Mode','Settings'] as const
export type Page=typeof pages[number]
interface UI {
  state:Snapshot|null
  page:Page
  nextByDate:Record<string,string>
  date:string
  error:string
  palette:boolean
  clockMs:number
  completedId?:string
  rest?:{id:string;since:number}
  examId?:string
  route:(page:Page)=>void
  setDate:(date:string)=>void
  setPalette:(value:boolean)=>void
  setError:(value:string)=>void
  accept:(state:Snapshot)=>void
}
export const useUI=create<UI>(set=>({
  state:null,nextByDate:{},page:'Today',date:'',error:'',palette:false,clockMs:0,
  route:page=>set(s=>({page,completedId:s.page==='Today'&&page!=='Today'?undefined:s.completedId})),setDate:date=>set({date}),setPalette:palette=>set({palette}),setError:error=>set({error}),
  accept:state=>set(previous=>{
    const last=previous.state?.active
    const finished=last?.kind==='study'&&!state.active&&state.data.sessions.some(s=>s.id===last.id)
    return {
      state,date:previous.date||studyDay(Date.now(),state.settings),
      completedId:state.active?undefined:finished?last.id:previous.completedId,
      rest:state.active?.status==='paused'&&state.active.id===previous.rest?.id?previous.rest:undefined
    }
  })
}))
export async function run(command:Command){
  try{
    useUI.getState().setError('')
    const state=await window.studyline.command(command)
    useUI.getState().accept(state)
    return true
  }catch(error){
    useUI.getState().setError((error instanceof Error?error.message:String(error)).replace(/^Error invoking remote method '[^']+': (Error: )?/,''))
    return false
  }
}
export function begin(subject:Subject,task:Task|null=null,extra:Partial<Start>={}){
  return run({kind:'start',value:{subjectId:subject.id,taskId:task?.id??null,topicId:task?.topicId??null,category:'New syllabus',notes:'',...extra}}).then(ok=>{if(ok)useUI.getState().route('Today');return ok})
}


export function useUpNext(tasks:Task[],date:string){
  const selected=useUI(s=>s.nextByDate[date])
  return tasks.find(t=>!t.done&&t.id===selected)??tasks.find(t=>!t.done)
}

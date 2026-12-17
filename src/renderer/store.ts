import { create } from 'zustand'
import type { Command, Desktop, Snapshot, Start, Subject, Task } from '../shared/model'
import { tasksOn } from '../shared/report'
import { studyDay } from '../shared/time'
declare global {interface Window{studyline:Desktop}}
export const pages=['Today','Study Timer','Planner','Calendar','Analytics','Syllabus','Study Groups','Leaderboard','Focus Mode','Settings'] as const
export type Page=typeof pages[number]
interface UI {
  state:Snapshot|null
  page:Page
  nextByDate:Record<string,string>
  date:string
  error:string
  palette:boolean
  clockMs:number
  newExam:boolean
  openExam:(value:boolean)=>void
  route:(page:Page)=>void
  setDate:(date:string)=>void
  setPalette:(value:boolean)=>void
  setError:(value:string)=>void
  accept:(state:Snapshot)=>void
}
export const useUI=create<UI>(set=>({
  state:null,nextByDate:{},page:'Today',date:'',error:'',palette:false,clockMs:0,newExam:false,openExam:newExam=>set({newExam}),
  route:page=>set({page}),setDate:date=>set({date}),setPalette:palette=>set({palette}),setError:error=>set({error}),
  accept:state=>set(previous=>({state,date:previous.date||studyDay(Date.now(),state.settings)}))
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
  return run({kind:'start',value:{subjectId:subject.id,taskId:task?.id??null,topicId:task?.topicId??null,category:'New syllabus',notes:'',...extra}})
}


export function useUpNext(tasks:Task[],date:string){
  const selected=useUI(s=>s.nextByDate[date])
  return tasks.find(t=>!t.done&&t.id===selected)??tasks.find(t=>!t.done)
}

export function useNextBlock(state:Snapshot){
  const date=studyDay(Date.now(),state.settings)
  const task=useUpNext(state.active?[]:tasksOn(state.data.tasks,date),date)
  if(!task)return null
  const subject=state.data.subjects.find(s=>s.id===task.subjectId&&!s.archived)
  return subject?{task,subject}:null
}

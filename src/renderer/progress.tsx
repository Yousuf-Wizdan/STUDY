import { lazy, Suspense } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { Snapshot } from '../shared/model'
import { dailyGoalProgress } from '../shared/goal'
import { datePlus, daysBetween, duration, studyDay } from '../shared/time'
import { Syllabus } from './exams'
import { useStudySlices } from './study'
import { useUI } from './store'
import { Heading, useElapsed } from './ui'

const Analytics=lazy(()=>import('./analytics').then(module=>({default:module.Analytics})))

function Overview({state}:{state:Snapshot}){
  const route=useUI(s=>s.route)
  const {data,settings}=state
  const today=studyDay(Date.now(),settings)
  const selected=useUI(s=>s.examId)
  const exam=data.exams.find(e=>e.id===selected)??data.exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0]??data.exams[0]
  const topics=data.topics.filter(t=>t.examId===exam?.id)
  const mock=data.mocks.filter(m=>m.examId===exam?.id).sort((a,b)=>b.date.localeCompare(a.date))[0]
  const totals=new Map<string,number>()
  for(const slice of useStudySlices(state,useElapsed()))totals.set(slice.date,(totals.get(slice.date)??0)+slice.ms)
  const days=Array.from({length:7},(_,i)=>datePlus(today,i-6))
  const values=days.map(d=>totals.get(d)??0)
  const max=Math.max(1,...values)
  const total=values.reduce((n,v)=>n+v,0)
  const goal=dailyGoalProgress(values[6],settings.daily)
  let streak=0
  const last=totals.get(today)?today:datePlus(today,-1)
  while(totals.get(datePlus(last,-streak)))streak++
  return <>
    <Heading title="Progress" actions={exam&&<button className="quiet" onClick={()=>route('Syllabus')}>{exam.name} · {exam.date>=today?daysBetween(today,exam.date)+' days left':exam.date}</button>}/>
    {total||topics.length||mock?<div className="overview-values">
      <div><small>Last 7 days</small><strong>{duration(total)}</strong></div>
      {topics.length>0&&<div><small>Syllabus covered</small><strong>{Math.round(topics.filter(t=>t.done).length/topics.length*100)}%</strong></div>}
      {mock&&<div><small>Latest mock</small><strong>{mock.score} / 100</strong></div>}
    </div>:<div className="empty">Finish a study session or add an exam to track your preparation.</div>}
    <div className="history-head"><h2>Study time</h2><button className="quiet" onClick={()=>route('Analytics')}>Detailed analytics <ArrowUpRight/></button></div>
    {total>0&&<div className="week-chart">{days.map((d,i)=><div key={d} title={d}>
      <small>{duration(values[i])}</small><div><i style={{height:values[i]/max*100+'%',minHeight:values[i]?2:0}}/></div>
      <small>{i===6?'Today':new Date(d+'T12:00').toLocaleDateString('en',{weekday:'short'})}</small>
    </div>)}</div>}
    {streak>0&&<details><summary>Daily goals and streak</summary><p>{streak}-day streak</p>
      {goal.starCount>0&&<p aria-label={goal.earned+' of '+goal.starCount+' stars'}>{'★'.repeat(goal.earned)+'☆'.repeat(goal.starCount-goal.earned)}</p>}
      <p>{settings.daily?duration(values[6])+' of '+duration(settings.daily*60000):'No daily goal'}</p>
    </details>}
  </>
}

export function Progress({state}:{state:Snapshot}){
  const page=useUI(s=>s.page)
  const route=useUI(s=>s.route)
  return <>
    <nav className="subnav" aria-label="Progress sections">
      {(['Progress','Syllabus','Mock tests'] as const).map(name=><button key={name} aria-current={(page==='Analytics'?'Progress':page)===name?'page':undefined} onClick={()=>route(name)}>{name==='Progress'?'Overview':name}</button>)}
    </nav>
    {page==='Analytics'?<Suspense fallback={<p>Loading analytics…</p>}><Analytics state={state}/></Suspense>:
      page==='Progress'?<Overview state={state}/>:<Syllabus state={state} mocksOnly={page==='Mock tests'}/>}
  </>
}

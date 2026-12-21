import { useEffect, useState } from 'react'
import { Plus, ArrowUpRight, CalendarDays, Play, Star, Flame } from 'lucide-react'
import type { Session, Snapshot, Subject } from '../shared/model'
import { categories } from '../shared/model'
import { dailyGoalProgress } from '../shared/goal'
import { tasksOn } from '../shared/report'
import { datePlus, daysBetween, display, duration, split, studyDay, total } from '../shared/time'
import { begin, run, useUI } from './store'
import { TaskEditor } from './planner'
import { TimerScene } from './timer-scene'
import { Empty, Goal, Heading, Modal, Panel, Recovery, SessionEditor, SessionRows, SubjectPicker, SubjectEditor, SubjectRows, Submit, TimerActions, formDate, str, useElapsed, val } from './ui'
export const gateSubjects=['Engineering Mathematics','General Aptitude','Programming and Data Structures','Algorithms','Operating Systems','Database Management Systems','Computer Networks','Theory of Computation','Compiler Design','Digital Logic','Computer Organization and Architecture']
const codes=['MATH','GA','DS','ALGO','OS','DBMS','CN','TOC','CD','DL','COA']
const colors=['#c7ed52','#ff9a68','#f1be79','#94c984','#e9d797','#ef9aa2','#dfbd4e']
export async function addGate(state:Snapshot){
  for(const [index,name] of gateSubjects.entries()){
    if(state.data.subjects.some(s=>s.name===name))continue
    if(!await run({kind:'put',entry:{table:'subjects',value:{id:crypto.randomUUID(),name,code:codes[index],color:colors[index%colors.length],target:60,archived:false,order:state.data.subjects.length+index}}}))return
  }
}
export function Today({state}:{state:Snapshot}){
  const route=useUI(s=>s.route)
  const setDate=useUI(s=>s.setDate)
  const [subjectEdit,setSubject]=useState<boolean>(false)
  const [sessionEdit,setSession]=useState<Session|null>(null)
  const [taskEdit,setTask]=useState<ReturnType<typeof tasksOn>[number]|null|undefined>(undefined)
  const [celebrating,setCelebrating]=useState(false)
  useEffect(()=>{if(!celebrating)return;const timeout=window.setTimeout(()=>setCelebrating(false),1800);return()=>window.clearTimeout(timeout)},[celebrating])
  const today=studyDay(Date.now(),state.settings)
  const slices=split(state.data.sessions.filter(s=>s.kind==='study'),state.settings)
  const byDay=(date:string)=>slices.filter(s=>s.date===date).reduce((sum,s)=>sum+s.ms,0)
  const elapsed=useElapsed()
  const live=state.active?.kind==='study'?elapsed:0
  const liveSlices=state.active?.kind==='study'&&state.active.segments.length?split([{...state.active,source:'timer',segments:state.active.segments.map((s,i,a)=>i===a.length-1&&state.running?{...s,ms:s.ms+Math.max(0,live-total(a))}:s)}],state.settings):[]
  const activeToday=liveSlices.length?liveSlices.filter(s=>s.date===today).reduce((n,s)=>n+s.ms,0):live
  const studied=byDay(today)+activeToday
  const week=Array.from({length:7},(_,i)=>({date:datePlus(today,i-6),ms:byDay(datePlus(today,i-6))+(i===6?activeToday:0)}))
  const history=[...new Map(slices.filter(s=>s.date===today).map(s=>[s.session.id,s.session])).values()].reverse()
  const dates=new Set(slices.map(s=>s.date))
  if(activeToday>0)dates.add(today)
  let streak=0
  const streakStart=dates.has(today)?today:datePlus(today,-1)
  while(dates.has(datePlus(streakStart,-streak)))streak++
  const todayTasks=tasksOn(state.data.tasks,today)
  const upcoming=state.data.exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date))
  const sections=state.settings.sections
  const maxFocus=Math.max(0,...slices.filter(s=>s.date===today).map(s=>s.ms),...liveSlices.filter(s=>s.date===today).map(s=>s.ms))
  const weekTotal=week.reduce((sum,d)=>sum+d.ms,0)
  const plan=todayTasks.reduce((sum,t)=>sum+t.duration*60000,0)
  const goal=dailyGoalProgress(studied,state.settings.daily)
  return <><Heading title="Today" detail={formDate(today)} actions={<button onClick={()=>{setDate(today);route('Planner')}}><CalendarDays/> Open planner</button>}/>
    {state.active?.status==='interrupted'&&<Recovery state={state}/>}
    <div className="mochi-dashboard"><TimerScene state={state} onAddSubject={()=>setSubject(true)} celebrating={celebrating}/><section className="mochi-day">
      <div className="mochi-goal">
        <div className="mochi-goal-heading"><strong>Daily goal</strong>
          {goal.starCount>0&&<span>{Math.floor(goal.completed/(state.settings.daily*60000)*100)}%</span>}
        </div>
        {goal.starCount>0?<>
          <div className="goal-summary">
            <strong>{duration(studied)} <small>of {duration(state.settings.daily*60000)}</small></strong>
            <div className="mochi-stars" role="meter" aria-label="Daily study goal" aria-valuemin={0} aria-valuemax={state.settings.daily} aria-valuenow={goal.completed/60000} aria-valuetext={`${duration(studied)} of ${duration(state.settings.daily*60000)}`}>
              {Array.from({length:goal.starCount},(_,i)=><span key={i} className={i<goal.earned?'earned':''}><Star fill={i<goal.earned?'currentColor':'none'}/></span>)}
            </div>
          </div>
          <div className="mochi-goal-track"><i style={{width:goal.completed/(state.settings.daily*60000)*100+'%'}}/></div>
          <small>{goal.earned===goal.starCount?'Goal complete!':duration(Math.max(0,state.settings.daily*60000-studied))+' to go'}</small>
        </>:<p className="muted">Set a daily goal in Settings to earn stars.</p>}
        {sections.includes('tasks')&&todayTasks.length>0&&<small> · {todayTasks.filter(t=>t.done).length} of {todayTasks.length} tasks done</small>}
      </div>
      {sections.includes('tasks')&&<section className="checklist"><div className="mochi-task-head"><h3>My checklist</h3><button onClick={()=>setTask(null)}><Plus/> Add task</button></div>
        <div className="mochi-task-list">{todayTasks.length?todayTasks.map(t=>{
          const subject=state.data.subjects.find(s=>s.id===t.subjectId&&!s.archived)
          const active=state.active?.taskId===t.id
          const status=state.active?.kind==='break'?'Break':state.running?'Studying now':state.active?.status==='interrupted'?'Interrupted':'Paused'
          return <div className={'mochi-task-row '+(active?'active':'')} key={t.id}>
            <input type="checkbox" aria-label={'Complete '+t.name} checked={t.done} onChange={async()=>{
              if(await run({kind:'put',entry:{table:'tasks',value:{...t,done:!t.done}}})&&!t.done)setCelebrating(true)
            }}/>
            <button className="mochi-task-name" onClick={()=>setTask(t)}>
              <strong className={t.done?'done':''}>{t.name}</strong>
              <small>{subject?.name??'No subject'} · {duration(t.duration*60000)}{active?' · '+status:''}</small>
            </button>
            <time>{String(Math.floor(t.start/60)).padStart(2,'0')}:{String(t.start%60).padStart(2,'0')}</time>
            {subject&&!t.done&&!active&&<button className="icon quiet" aria-label={'Start '+t.name} onClick={()=>void begin(subject,t)}><Play/></button>}
          </div>
        }):<div className="mochi-empty"><p>No tasks yet. Add a task to plan your next session.</p></div>}</div>
      </section>}
      <div className="mochi-streak"><Flame aria-hidden="true"/><strong>{streak?streak+'-day streak':'Study today to start a streak'}</strong>{maxFocus>0&&<span>Longest session {duration(maxFocus)}</span>}</div>
    </section></div>
    <div className="today-grid">
      <section className="panel mochi-progress"><div className="panel-head"><h2>Study progress</h2><strong>{duration(weekTotal)} in 7 days</strong></div><div className="pair-label"><span>Planned <strong>{duration(plan)}</strong></span><span>Actual <strong>{duration(studied)}</strong></span></div><div className="combined-goal" aria-label={"Planned "+duration(plan)+", actual "+duration(studied)}><i style={{width:studied/Math.max(plan,studied,state.settings.daily*60000,1)*100+"%"}}/>{plan>0&&<b title="Planned time" style={{left:Math.min(99.5,plan/Math.max(plan,studied,state.settings.daily*60000,1)*100)+"%"}}/>}</div></section>
      {sections.includes('subjects')&&<Panel title="Subjects" action={<button className="quiet" onClick={()=>setSubject(true)}><Plus/> Add subject</button>}>{state.data.subjects.some(s=>!s.archived)?<SubjectRows state={state}/>:<Empty><p>Add the subjects you want to track.</p><button onClick={()=>void addGate(state)}>Add GATE subjects</button></Empty>}</Panel>}
      {sections.includes('week')&&<Panel title="Last 7 days" action={<button className="quiet" onClick={()=>route('Analytics')}>Analytics <ArrowUpRight/></button>}><div className="spark-bars">{week.map(d=><div key={d.date} title={d.date+' · '+duration(d.ms)}><div><i style={{height:d.ms/Math.max(3600000,...week.map(x=>x.ms))*100+'%'}}/></div><small>{new Date(d.date+'T12:00').toLocaleDateString('en',{weekday:'short'})}</small></div>)}</div></Panel>}
      {sections.includes('exams')&&<Panel title="Upcoming exams" action={<button className="icon" aria-label="Open syllabus tracker" onClick={()=>route('Syllabus')}><ArrowUpRight/></button>}>{upcoming.length?upcoming.slice(0,5).map(e=><div className="list-row" key={e.id}><span>{e.name}</span><span className="right-number">{daysBetween(today,e.date)?'D−'+daysBetween(today,e.date):'Today'}</span></div>):<Empty><p>Add an exam to see its countdown.</p><button onClick={()=>{route("Syllabus");useUI.getState().openExam(true)}}>Add exam</button></Empty>}</Panel>}
      {sections.includes('history')&&<Panel title="Recent sessions" classes="span-all"><SessionRows state={state} sessions={history} onEdit={setSession}/></Panel>}
    </div>
    {subjectEdit&&<SubjectEditor value={null} state={state} close={()=>setSubject(false)}/>}
    {taskEdit!==undefined&&<TaskEditor state={state} value={taskEdit} date={today} close={()=>setTask(undefined)}/>}
    {sessionEdit&&<SessionEditor value={sessionEdit} state={state} date={today} close={()=>setSession(null)}/>}
  </>
}
export function Study({state}:{state:Snapshot}){
  const [subject,setSubject]=useState<Subject|null|undefined>(undefined)
  const [record,setRecord]=useState<Session|null|undefined>(undefined)
  const [notes,setNotes]=useState(false)
  const active=state.active
  const today=studyDay(Date.now(),state.settings)
  const recent=[...new Map(split(state.data.sessions,state.settings).filter(s=>s.date===today).map(s=>[s.session.id,s.session])).values()].reverse()
  return <><Heading title="Study timer" detail={formDate(today)} actions={<button onClick={()=>setRecord(null)}><Plus/> Log session</button>}/>
    {active?.status==='interrupted'&&<Recovery state={state}/>}
    <div className="study-grid"><div>{!active&&<div className="actions preset-row"><span className="muted">Study / break (min)</span>{[['25 / 5',25,5],['50 / 10',50,10],['90 / 15',90,15]].map(([label,work,short])=><button key={label} aria-pressed={state.settings.config.mode==='Pomodoro'&&state.settings.config.work===work&&state.settings.config.short===short} onClick={()=>void run({kind:'settings',value:{...state.settings,config:{...state.settings.config,mode:'Pomodoro',work:Number(work),short:Number(short)}}})}>{label}</button>)}<select aria-label="Timer mode" value={state.settings.config.mode} onChange={event=>{const mode=event.target.value;if(mode==='Stopwatch'||mode==='Countdown'||mode==='Pomodoro')void run({kind:'settings',value:{...state.settings,config:{...state.settings.config,mode}}})}}><option>Stopwatch</option><option>Countdown</option><option>Pomodoro</option></select></div>}
      <TimerScene state={state} onAddSubject={()=>setSubject(null)}>{active&&<button className="quiet" onClick={()=>setNotes(true)}>Session details</button>}</TimerScene></div><Panel title="Subjects" action={<button className="quiet" onClick={()=>setSubject(null)}><Plus/> Add subject</button>}>{!state.data.subjects.some(s=>!s.archived)&&<Empty><p>Add a subject or start with the GATE CSE list.</p><button onClick={()=>void addGate(state)}>Add GATE subjects</button></Empty>}<SubjectRows state={state} onEdit={setSubject}/></Panel></div>
    <Panel title="Today’s sessions"><SessionRows state={state} sessions={recent} onEdit={setRecord}/></Panel>
    {subject!==undefined&&<SubjectEditor state={state} value={subject} close={()=>setSubject(undefined)}/>}
    {record!==undefined&&<SessionEditor state={state} date={today} value={record} close={()=>setRecord(undefined)}/>}
    {notes&&active&&<Modal title="Session details" onClose={()=>setNotes(false)}><form onSubmit={async event=>{const f=val(event);if(await run({kind:'annotate',category:str(f,'category'),notes:str(f,'notes'),topicId:str(f,'topic')||null}))setNotes(false)}}>
      <label>Category<input name="category" list="categories" required defaultValue={active.category}/><datalist id="categories">{categories.map(c=><option key={c}>{c}</option>)}</datalist></label>
      <label>Syllabus topic<select name="topic" defaultValue={active.topicId??''}><option value="">No topic</option>{state.data.topics.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label>Notes<textarea name="notes" defaultValue={active.notes}/></label><footer className="actions"><Submit/></footer>
    </form></Modal>}
  </>
}
export function Focus({state,exit}:{state:Snapshot;exit:()=>void}){
  const [quiet,setQuiet]=useState(false)
  useEffect(()=>{
    if(!state.running){setQuiet(false);return}
    let wait:ReturnType<typeof setTimeout>
    const reveal=()=>{clearTimeout(wait);setQuiet(false);wait=setTimeout(()=>setQuiet(true),5000)}
    reveal()
    window.addEventListener('pointermove',reveal)
    window.addEventListener('keydown',reveal)
    return()=>{clearTimeout(wait);window.removeEventListener('pointermove',reveal);window.removeEventListener('keydown',reveal)}
  },[state.running])
  const ms=useElapsed()
  const today=studyDay(Date.now(),state.settings)
  const subject=state.data.subjects.find(s=>s.id===state.active?.subjectId)
  const studied=split(state.data.sessions.filter(s=>s.kind==='study'),state.settings).filter(s=>s.date===today).reduce((sum,s)=>sum+s.ms,0)
  return <div className={"focus-view "+(quiet?"quiet-focus ":"")+(state.active&&!state.running?"paused-focus":"")} data-theme={state.settings.theme==='Light'?'Light':'OLED'}>
    <button className="focus-exit" onClick={exit}>{state.guard==='active'||state.guard==='starting'?'Exit full screen':'Exit focus'} <kbd>Esc</kbd></button>
    <div className="focus-content"><div className="eyebrow">{state.active?.kind==='break'?'Break':subject?.name??'Deep work'}{state.active&&!state.running?' · '+state.active.status:''}</div>
    <div className="focus-clock">{display(state.target?Math.max(0,state.target-ms):ms)}</div>
    {state.active?.taskId&&<p>{state.data.tasks.find(t=>t.id===state.active?.taskId)?.name}</p>}
    <div className="actions center"><TimerActions state={state}/><SubjectPicker state={state}/></div>
    <Goal value={studied+(state.active?.kind==='study'?ms:0)} max={state.settings.daily*60000} label="Daily study goal"/>
    {state.settings.clock&&<p className="muted">{new Intl.DateTimeFormat('en-GB',{timeZone:state.settings.zone,timeStyle:'short'}).format(Date.now())}</p>}</div>
  </div>
}
export function StartTopic({state,topicId,subjectId,category='New syllabus'}:{state:Snapshot;topicId:string;subjectId:string|null;category?:string}){
  const s=state.data.subjects.find(s=>s.id===subjectId&&!s.archived)
  return s?<button onClick={()=>void begin(s,null,{topicId,category})}>Study</button>:null
}

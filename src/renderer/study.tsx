import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Clock3, Coffee, Ellipsis, Maximize2, PanelTop, Play, Plus, Sun } from 'lucide-react'
import type { Session, Snapshot, Subject, Task } from '../shared/model'
import { categories } from '../shared/model'
import { tasksOn } from '../shared/report'
import { daysBetween, display, duration, split, studyDay, total } from '../shared/time'
import { begin, run, useUI, useUpNext } from './store'
import { TaskEditor } from './planner'
import { GateTemplate } from './gate'
import { CompanionArt } from './companions'
import { Goal, Modal, Recovery, SessionEditor, SessionRows, SubjectPicker, SubjectEditor, Submit, TimerActions, formDate, str, useElapsed, val } from './ui'

export function linkedTask(state:Snapshot,id?:string|null){
  if(!id)return
  const task=state.data.tasks.find(t=>t.id===id)
  const date=id.match(/@(\d{4}-\d{2}-\d{2})$/)?.[1]
  if(task||!date)return task
  return tasksOn(state.data.tasks,date).find(t=>t.id===id)
}

export function useStudySlices(state:Snapshot,elapsed:number){
  const {active,running,data,settings}=state
  const history=useMemo(()=>split(data.sessions.filter(s=>s.kind==='study'),settings),[data.sessions,settings])
  if(active?.kind==='study'){
    const extra=running?Math.max(0,elapsed-total(active.segments)):0
    const segments=active.segments.map((s,i)=>i===active.segments.length-1?{...s,ms:s.ms+extra}:s)
    return history.concat(split([{...active,segments,source:'timer'}],settings))
  }
  return history
}

function DailyGoal({state}:{state:Snapshot}){
  const today=studyDay(Date.now(),state.settings)
  const ms=useElapsed()
  const studied=useStudySlices(state,ms).filter(s=>s.date===today).reduce((sum,s)=>sum+s.ms,0)
  const max=state.settings.daily*60000
  return <button className="daily" title="Open Progress" onClick={()=>useUI.getState().route('Progress')}>
    <span>Daily goal</span><span><strong>{duration(studied)}</strong>{max?' / '+duration(max).replace(' 0m',''):''}</span>
    {max>0&&<span className="goal-track" role="meter" aria-label="Daily study goal" aria-valuemin={0} aria-valuemax={Math.max(max,studied)} aria-valuenow={studied}><i style={{width:Math.min(100,studied/max*100)+'%'}}/></span>}
  </button>
}

function RestClock({since,minutes}:{since:number;minutes:number}){
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(id)},[])
  const remaining=Math.max(0,since+minutes*60000-now)
  return <div className="study-clock" role="timer">{display(remaining)}</div>
}

function ActiveSession({state,details}:{state:Snapshot;details:()=>void}){
  const elapsed=useElapsed()
  const rest=useUI(s=>s.rest)
  const a=state.active!
  const subject=state.data.subjects.find(s=>s.id===a.subjectId)
  const task=linkedTask(state,a.taskId)
  const onBreak=rest?.id===a.id||a.kind==='break'
  const mood=onBreak?'break':state.running?'studying':'paused'
  async function takeBreak(){
    if(state.running&&!await run({kind:'toggle'}))return
    if(useUI.getState().state?.active?.id===a.id)useUI.setState({rest:{id:a.id,since:Date.now()}})
  }
  if(a.status==='interrupted')return <Recovery state={state}/>
  return <section className="active-session">
    <div className="actions session-tools">
      <button className="quiet" onClick={()=>void run({kind:'window',action:'focus'})}><Maximize2/>Focus Mode</button>
      <button className="quiet" onClick={()=>void run({kind:'window',action:'mini'})}><PanelTop/>Mini timer</button>
      <button className="quiet icon" aria-label="Session details" title="Session details" onClick={details}><Ellipsis/></button>
    </div>
    <div className="stage">
      {state.settings.illustrated&&<CompanionArt scene={state.settings.scene??'volt'} mood={mood}/>}
      <div className="kicker" role="status">{onBreak?(a.kind==='break'&&!state.running?'Break paused':'On break'):state.running?'Studying':'Paused'}</div>
      {rest?.id===a.id?<RestClock since={rest.since} minutes={a.config.short}/>:<div className="study-clock" role="timer">{display(state.target?Math.max(0,state.target-elapsed):elapsed)}</div>}
      <span className="muted truncate" title={subject?.name}>{subject?.name}</span>
      <h2 title={task?.name}>{task?.name??a.category}</h2>
      <div className="actions center study-buttons"><TimerActions state={state}/>{!onBreak&&<button className="quiet" onClick={()=>void takeBreak()}><Coffee/>Break</button>}</div>
    </div>
    <DailyGoal state={state}/>
  </section>
}

export function Today({state}:{state:Snapshot}){
  const {data,settings,active}=state
  const route=useUI(s=>s.route)
  const today=studyDay(Date.now(),settings)
  const [subjectEdit,setSubject]=useState<Subject|null|undefined>()
  const [record,setRecord]=useState<Session|null|undefined>()
  const [taskEdit,setTask]=useState<Task|null|undefined>()
  const [menu,setMenu]=useState(false)
  const [subjects,setSubjects]=useState(false)
  const [notes,setNotes]=useState(false)
  const [gate,setGate]=useState(false)
  const [undo,setUndo]=useState<string>()
  const [chosen,setChosen]=useState<string>()
  const completedId=useUI(s=>s.completedId)
  const saved=data.sessions.find(s=>s.id===completedId)
  const tasks=tasksOn(data.tasks,today)
  const finishedTask=linkedTask(state,saved?.taskId)
  const queue=tasks.filter(t=>!t.done)
  const next=useUpNext(queue,today)
  const task=chosen?undefined:next
  const available=data.subjects.filter(s=>!s.archived).sort((a,b)=>a.order-b.order)
  const lastSubject=data.sessions.findLast(s=>s.kind==='study')?.subjectId
  const subject=available.find(s=>s.id===(chosen??task?.subjectId))??(!task?available.find(s=>s.id===lastSubject)??available[0]:undefined)
  const exam=data.exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0]
  const suggestion=queue.find(t=>t.id!==finishedTask?.id)
  const history=menu?[...new Map(split(data.sessions,settings).filter(s=>s.date===today).map(s=>[s.session.id,s.session])).values()].reverse():[]
  const config=settings.config
  const choose=(t:Task)=>{
    setChosen(undefined)
    useUI.setState(s=>({nextByDate:{...s.nextByDate,[today]:t.id}}))
  }
  const complete=async(t:Task)=>{
    if(!await run({kind:'put',entry:{table:'tasks',value:{...t,done:true}}}))return
    setUndo(t.id)
    setMenu(false)
    useUI.setState({completedId:undefined})
  }
  useEffect(()=>{
    if(!undo)return
    const timer=setTimeout(()=>setUndo(undefined),5000)
    return()=>clearTimeout(timer)
  },[undo])
  useEffect(()=>{
    if(active){setMenu(false);setSubjects(false);setChosen(undefined)}
    else setNotes(false)
  },[active])
  useEffect(()=>{
    const key=(event:KeyboardEvent)=>{
      if(event.target!==document.body||event.repeat||event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]'))return
      if(event.key==='Enter')document.querySelector<HTMLButtonElement>('.start-study')?.click()
      if(event.key.toLowerCase()==='n'&&!active&&!saved)setTask(null)
    }
    window.addEventListener('keydown',key)
    return()=>window.removeEventListener('keydown',key)
  },[active,saved])
  const add=<button className="quiet" onClick={()=>setTask(null)}><Plus/>Add task</button>
  return <>
    <h1 className="sr-only">Today</h1>
    {active?<ActiveSession state={state} details={()=>setNotes(true)}/>:saved?
      <section className="welcome">
        <div className="kicker">Session complete</div>
        <h2>{duration(total(saved.segments))} studied</h2>
        <p>{data.subjects.find(s=>s.id===saved.subjectId)?.name} · {finishedTask?.name??saved.category}</p>
        <div className="actions center study-buttons">
          {finishedTask&&!finishedTask.done&&<button className="primary" onClick={()=>void complete(finishedTask)}>Complete task</button>}
          <button onClick={()=>useUI.setState({completedId:undefined})}>{finishedTask&&!finishedTask.done?'Continue later':'Back to Today'}</button>
        </div>
        {suggestion&&<small>Next up · {suggestion.name}</small>}
      </section>:!available.length?
      <section className="welcome"><h2>What are you studying?</h2><p>Start with 11 subjects and 44 topics, or build your own list.</p>
        <div className="actions center study-buttons"><button className="primary" onClick={()=>setGate(true)}>Set up GATE CSE <ArrowRight/></button><button className="quiet" onClick={()=>setSubject(null)}><Plus/>Custom subject</button></div>
      </section>:
      <section className="day-sheet">
        <header><div><strong><Sun/>{formDate(today)}</strong>
          {settings.sections.includes('exams')&&exam&&<button className="quiet exam-link" onClick={()=>{useUI.setState({examId:exam.id});route('Syllabus')}}>{exam.name} · {exam.date===today?'Today':daysBetween(today,exam.date)+' days left'}</button>}
        </div><DailyGoal state={state}/></header>
        <div className="recommend">
          <div className="kicker">{task?'Up next':'Study by subject'}</div>
          <h2 title={task?.name??subject?.name}>{task?.name??subject?.name}</h2>
          <div className="task-meta">
            <button className="quiet" title={subject?.name} onClick={()=>task&&!subject?setTask(task):setSubjects(true)}>{task?subject?.name??'Choose subject':'Change subject'}</button>
            <span>·</span><Clock3/>{task?task.duration+' min':config.mode}
          </div>
          <div className="actions study-buttons"><button className="primary start-study" onClick={()=>subject?void begin(subject,task):setTask(task)}><Play/>{subject?'Start studying':'Assign subject'} <kbd>↵</kbd></button>
            <button className="icon quiet" title="Task and timer options" aria-label="Task and timer options" onClick={()=>setMenu(true)}><Ellipsis/></button></div>
        </div>
        {settings.sections.includes('tasks')&&<div className="queue">
          <header><h3>Later today</h3>{add}</header>
          {queue.filter(t=>t!==task).slice(0,3).map(t=><div className="queue-line" key={t.id}>
            <input type="checkbox" aria-label={'Complete '+t.name} checked={false} onChange={()=>void complete(t)}/>
            <button title={'Study next: '+t.name} onClick={()=>choose(t)}><strong>{t.name}</strong><span>{available.find(s=>s.id===t.subjectId)?.name??'No subject'}</span><time>{t.duration} min</time></button>
          </div>)}
          {!queue.some(t=>t!==task)&&<p className="muted">{tasks.length?'No more tasks planned.':'No tasks planned yet.'}</p>}
        </div>}
      </section>}
    {undo&&<div className="undo" role="status">Task complete <button onClick={async()=>{
      const item=state.data.tasks.find(t=>t.id===undo)
      if(item&&await run({kind:'put',entry:{table:'tasks',value:{...item,done:false}}}))setUndo(undefined)
    }}>Undo</button></div>}
    {menu&&<Modal title="Task and timer options" onClose={()=>setMenu(false)}>
      <div className="actions">
        {task&&<><button onClick={()=>{setMenu(false);setTask(task)}}>Edit task</button><button onClick={()=>void complete(task)}>Complete task</button></>}
        {chosen&&next&&<button onClick={()=>{setMenu(false);choose(next)}}>Return to plan</button>}
        <button onClick={()=>{setMenu(false);setSubjects(true)}}>Study by subject</button>
      </div>
      <label className="mode-choice">Timer mode<select value={config.mode} onChange={e=>void run({kind:'settings',value:{...settings,config:{...config,mode:e.target.value as typeof config.mode}}})}><option>Stopwatch</option><option>Countdown</option><option>Pomodoro</option></select></label>
      <div className="actions"><small>Study / break</small>{[25,50,90].map((work,i)=><button key={work} onClick={()=>void run({kind:'settings',value:{...settings,config:{...config,mode:'Pomodoro',work,short:(i+1)*5}}})}>{work} / {(i+1)*5}</button>)}</div>
      <div className="history-head"><h3>Today’s sessions</h3><button className="quiet" onClick={()=>{setMenu(false);setRecord(null)}}><Plus/>Log session</button></div>
      <SessionRows state={state} sessions={history} onEdit={s=>{setMenu(false);setRecord(s)}}/>
    </Modal>}
    {subjects&&<Modal title="Study by subject" onClose={()=>setSubjects(false)}>
      {available.map(s=><button className="row-button" key={s.id} onClick={()=>{setChosen(s.id);setSubjects(false)}}>{s.name}</button>)}
      <button onClick={()=>{setSubjects(false);setSubject(null)}}><Plus/>Add subject</button>
    </Modal>}
    {gate&&<GateTemplate state={state} close={()=>setGate(false)}/>}
    {subjectEdit!==undefined&&<SubjectEditor value={subjectEdit} state={state} close={()=>setSubject(undefined)}/>}
    {taskEdit!==undefined&&<TaskEditor state={state} value={taskEdit} date={today} close={()=>setTask(undefined)}/>}
    {record!==undefined&&<SessionEditor state={state} date={today} value={record} close={()=>setRecord(undefined)}/>}
    {notes&&active&&<Modal title="Session details" onClose={()=>setNotes(false)}><form onSubmit={async event=>{const f=val(event);if(await run({kind:'annotate',category:str(f,'category'),notes:str(f,'notes'),topicId:str(f,'topic')||null}))setNotes(false)}}>
      <SubjectPicker state={state}/><label>Category<input name="category" list="categories" required defaultValue={active.category}/><datalist id="categories">{categories.map(c=><option key={c}>{c}</option>)}</datalist></label>
      <label>Syllabus topic<select name="topic" defaultValue={active.topicId??''}><option value="">No topic</option>{state.data.topics.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label>Notes<textarea name="notes" defaultValue={active.notes}/></label><footer className="actions"><Submit/></footer>
    </form></Modal>}
  </>
}
export function Focus({state,exit}:{state:Snapshot;exit:()=>void}){
  const [quiet,setQuiet]=useState(false)
  const completed=useUI(s=>s.completedId)
  const rest=useUI(s=>s.rest)
  const previous=useRef(state.active)
  useEffect(()=>{
    const last=previous.current
    previous.current=state.active
    if(last&&completed===last.id&&!state.active){
      useUI.getState().route('Today')
      exit()
    }
  },[completed,state.active,exit])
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
  const studied=useStudySlices(state,ms).filter(s=>s.date===today).reduce((sum,s)=>sum+s.ms,0)
  return <div className={"focus-view "+(quiet?"quiet-focus ":"")+(state.active&&!state.running?"paused-focus":"")}>
    <button className="focus-exit" onClick={exit}>{state.guard==='active'||state.guard==='starting'?'Exit full screen':'Exit focus'} <kbd>Esc</kbd></button>
    <div className="focus-content"><div className="eyebrow">{rest||state.active?.kind==='break'?'Break':subject?.name??'Deep work'}{!rest&&state.active&&!state.running?' · '+state.active.status:''}</div>
    {rest&&state.active?<RestClock since={rest.since} minutes={state.active.config.short}/>:<div className="focus-clock">{display(state.target?Math.max(0,state.target-ms):ms)}</div>}
    {state.active?.taskId&&<p>{linkedTask(state,state.active?.taskId)?.name}</p>}
    {state.active?.status==='interrupted'?<Recovery state={state}/>:<div className="actions center"><TimerActions state={state}/><SubjectPicker state={state}/></div>}
    <Goal value={studied} max={state.settings.daily*60000} label="Daily study goal"/>
    {state.settings.clock&&<p className="muted">{new Intl.DateTimeFormat('en-GB',{timeZone:state.settings.zone,timeStyle:'short'}).format(Date.now())}</p>}</div>
  </div>
}
export function StartTopic({state,topicId,subjectId,category='New syllabus'}:{state:Snapshot;topicId:string;subjectId:string|null;category?:string}){
  const s=state.data.subjects.find(s=>s.id===subjectId&&!s.archived)
  return s?<button onClick={()=>void begin(s,null,{topicId,category})}>Study</button>:null
}

import { useEffect, useRef, useState, type CSSProperties, type DragEvent } from 'react'
import { ChevronLeft, ChevronRight, Plus, Play, ArrowUpRight, CircleDot, NotebookPen, Copy } from 'lucide-react'
import { day } from '../shared/model'
import { tasksOn } from '../shared/report'
import type { Session, Snapshot, Task } from '../shared/model'
import { datePlus, duration, localTime, split, studyDay, wallTime } from '../shared/time'
import { begin, run, useUI, useUpNext } from './store'
import { Empty, Heading, Modal, Pair, Panel, SessionEditor, SessionRows, Submit, formDate, num, str, val } from './ui'
const hm=(minute:number)=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')
const toMinute=(value:string)=>{const [h,m]=value.split(':').map(Number);return h*60+m}
export const tasksFor=(state:Snapshot,date:string)=>tasksOn(state.data.tasks,date)
export function DateNav({date,onDate,step=1}:{date:string;onDate:(date:string)=>void;step?:number}){
  return <div className="actions date-nav"><button className="icon" aria-label="Previous date" onClick={()=>onDate(datePlus(date,-step))}><ChevronLeft/></button><input aria-label="Selected date" type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" key={date} defaultValue={date} onChange={e=>{const parsed=day.safeParse(e.target.value);if(parsed.success)onDate(parsed.data)}}/><button className="icon" aria-label="Next date" onClick={()=>onDate(datePlus(date,step))}><ChevronRight/></button></div>
}
function suggestedStart(date:string,settings:Snapshot['settings']){
  const now=Date.now()
  if(date!==studyDay(now,settings))return 540
  const current=toMinute(localTime(now,settings.zone))
  return Math.min(1430,(Math.floor(current/10)+1)*10)
}
export function TaskEditor({state,value,date,minute,close}:{state:Snapshot;value:Task|null;date:string;minute?:number;close:()=>void}){
  const [startMinute]=useState(()=>value?.start??minute??suggestedStart(date,state.settings))
  const detailsEdited=useRef(false)
  const checklistText=value?.checklist?.map(item=>item.text).join('\n')??''
  return <Modal title={value?'Edit study block':'Plan a study block'} onClose={close}><form className="block-form" onSubmit={async event=>{
    const f=val(event)
    const priority=str(f,'priority')
    const repeat=str(f,'repeat')
    if(priority!=='Low'&&priority!=='Normal'&&priority!=='High')return
    if(repeat!=='None'&&repeat!=='Daily'&&repeat!=='Weekly')return
    const start=Math.min(1430,Math.round(toMinute(str(f,'start'))/10)*10)
    const checklist=str(f,'checklist')
    const details=value&&!detailsEdited.current?value:{
      priority,repeat,topicId:str(f,'topic')||null,done:f.has('done'),notes:str(f,'notes'),deadline:str(f,'deadline')||null,
      checklist:checklist===checklistText?value?.checklist:checklist.split(/\r?\n/).map(text=>text.trim()).filter(Boolean)
        .map(text=>({text,done:value?.checklist?.find(item=>item.text===text)?.done??false}))
    } satisfies Partial<Task>
    const block:Task={
      ...details,id:value?.id??crypto.randomUUID(),name:str(f,'name'),date:str(f,'date'),
      start,duration:Math.min(1440-start,num(f,'duration')),subjectId:str(f,'subject')||null
    }
    if(await run({kind:'put',entry:{table:'tasks',value:block}}))close()
  }}>
    <div className="block-fields">
      <label>Task<input name="name" required maxLength={160} defaultValue={value?.name} autoFocus/></label>
      <div className="form-grid triple">
        <label>Date<input name="date" type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" required defaultValue={value?.date??date}/></label>
        <label>Start<input name="start" type="text" inputMode="numeric" placeholder="HH:MM" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" required defaultValue={hm(startMinute)}/></label>
        <label>Duration (minutes)<input name="duration" type="number" required min="10" max="1440" step="10" defaultValue={value?.duration??Math.min(60,1440-startMinute)}/></label>
      </div>
      <label>Subject (optional)<select name="subject" defaultValue={value?.subjectId??''}><option value="">No subject</option>{state.data.subjects.filter(s=>!s.archived||s.id===value?.subjectId).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <details onChange={()=>{detailsEdited.current=true}}>
        <summary>More details</summary>
        <div className="form-grid">
          <label>Priority<select name="priority" defaultValue={value?.priority??'Normal'}><option>Low</option><option>Normal</option><option>High</option></select></label>
          <label>Topic<select name="topic" defaultValue={value?.topicId??''}><option value="">No topic</option>{state.data.topics.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label>Repeat<select name="repeat" defaultValue={value?.repeat??'None'}><option>None</option><option>Daily</option><option>Weekly</option></select></label>
          <label>Deadline (YYYY-MM-DD)<input name="deadline" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" defaultValue={value?.deadline??''}/></label>
          <label className="check-label"><input type="checkbox" name="done" defaultChecked={value?.done}/> Completed</label>
          <label className="block-wide">Checklist items, one per line<textarea name="checklist" defaultValue={checklistText}/></label>
          <label className="block-wide">Notes<textarea name="notes" defaultValue={value?.notes}/></label>
        </div>
      </details>
    </div>
    <footer className="actions">{value&&<button type="button" className="danger" onClick={async()=>{if(!state.data.tasks.some(t=>t.id===value.id)){if(await run({kind:'put',entry:{table:'tasks',value:{...value,done:true,duration:10,notes:'Skipped occurrence'}}}))close()}else if(confirm('Delete this study block?')&&await run({kind:'remove',table:'tasks',id:value.id}))close()}}>{state.data.tasks.some(t=>t.id===value.id)?'Delete':'Skip occurrence'}</button>}<Submit/></footer>
  </form></Modal>
}
export function Planner({state}:{state:Snapshot}){
  const date=useUI(s=>s.date)
  const setDate=useUI(s=>s.setDate)
  const [view,setView]=useState('Agenda')
  const [edit,setEdit]=useState<Task|null|undefined>()
  const [record,setRecord]=useState<Session|null>(null)
  const [minute,setMinute]=useState<number>()
  const [template,setTemplate]=useState(false)
  const [notesOpen,setNotesOpen]=useState(false)
  const ref=useRef<HTMLDivElement>(null)
  const tasks=tasksFor(state,date).filter(t=>t.notes!=='Skipped occurrence')
  const next=useUpNext(tasks,date)
  const columns=[
    {name:'To study',items:tasks.filter(t=>!t.done&&t!==next)},
    {name:'Up next',items:next?[next]:[]},
    {name:'Done',items:tasks.filter(t=>t.done)}
  ]
  const settings=state.settings
  const data=state.data
  const start=wallTime(date,0,settings.zone)
  const end=wallTime(datePlus(date,1),0,settings.zone)
  const actual=data.sessions.filter(s=>s.kind==='study').flatMap(session=>session.segments.map((s,index)=>({session,index,start:Math.max(s.start,start),end:Math.min(s.start+s.ms,end)}))).filter(s=>s.end>s.start)
  const gridMinutes=1440
  const hourHeight=90
  const px=hourHeight/60
  const gridHeight=hourHeight*24
  const minuteAt=(time:number)=>Math.min(1440,toMinute(localTime(time,settings.zone))+(time===end?1440:0))
  useEffect(()=>{if(ref.current)ref.current.scrollTop=(Math.max(0,(tasks[0]?.start??480)-40)/60)*hourHeight},[date,view])
  const planBlock=(at?:number)=>{setMinute(at);setEdit(null)}
  function drop(event:DragEvent<HTMLDivElement>){
    event.preventDefault()
    const item=tasks.find(t=>t.id===event.dataTransfer.getData('text/plain'))
    if(!item)return
    const offset=event.clientY-event.currentTarget.getBoundingClientRect().top
    const next=Math.max(0,Math.min(1440-item.duration,Math.floor(offset/gridHeight*gridMinutes/10)*10))
    void run({kind:'put',entry:{table:'tasks',value:{...item,start:next}}})
  }
  const notes=data.notes.find(n=>n.id===date)
  const dates=Array.from({length:7},(_,i)=>datePlus(date,i))
  const row=(t:Task)=>{
    const subject=data.subjects.find(s=>s.id===t.subjectId&&!s.archived)
    return <div className="agenda-line" key={t.id}>
      <time>{hm(t.start)}</time>
      <input aria-label={(t.done?'Reopen ':'Complete ')+t.name} type="checkbox" checked={t.done} onChange={()=>void run({kind:'put',entry:{table:'tasks',value:{...t,done:!t.done}}})}/>
      <button className="quiet task-name" onClick={()=>setEdit(t)}><strong>{t.name}</strong><small>{subject?.name??'No subject'} · {t.duration} min{t.deadline?' · Due '+t.deadline:''}</small></button>
      {!t.done&&<button className="quiet icon" title={t===next?'Up next':'Study next'} aria-label={'Study next: '+t.name} aria-pressed={t===next} onClick={()=>useUI.setState(s=>({nextByDate:{...s.nextByDate,[date]:t.id}}))}>{t===next?<CircleDot/>:<ArrowUpRight/>}</button>}
      {!t.done&&subject&&state.active?.taskId!==t.id&&<button className="quiet icon" aria-label={'Start '+t.name} onClick={()=>void begin(subject,t)}><Play/></button>}
    </div>
  }
  const done=tasks.filter(t=>t.done)
  return <><Heading title="Planner" actions={<button className="primary" onClick={()=>planBlock()}><Plus/> Add task</button>}/>
    <div className="toolbar agenda-toolbar">
      {view!=='Month'&&<DateNav date={date} onDate={setDate} step={view==='Week'?7:1}/>}
      <button className="icon quiet" aria-label="Daily notes" title="Daily notes" onClick={()=>setNotesOpen(true)}><NotebookPen/></button>
      <button className="icon quiet" aria-label="Copy schedule" title="Copy schedule" onClick={()=>setTemplate(true)}><Copy/></button>
      <select aria-label="Planner view" value={view} onChange={e=>setView(e.target.value)}>{['Agenda','Board','Day','Week','Month'].map(n=><option key={n}>{n}</option>)}</select>
    </div>
    {view==='Agenda'&&<section className="agenda" aria-label={formDate(date)}>
      {tasks.filter(t=>!t.done).map(row)}
      {!tasks.length&&<Empty>No tasks planned for {formDate(date)}.</Empty>}
      {done.length>0&&<details key={date}><summary>Completed · {done.length}</summary>{done.map(row)}</details>}
    </section>}
    {view==='Board'&&<>
      <div className="task-board">{columns.map(column=><section key={column.name}>
        <h2>{column.name} · {column.items.length}</h2>
        {column.items.map(t=>{
          const subject=data.subjects.find(s=>s.id===t.subjectId&&!s.archived)
          const active=state.active?.taskId===t.id
          return <article key={t.id}>
            <small>{subject?.name??'No subject'}{active?' · Current session':''}</small>
            <button className="board-title" onClick={()=>setEdit(t)}>{t.name}<small>{hm(t.start)} · {duration(t.duration*60000)}</small></button>
            <div className="actions">
              {!t.done&&t!==next&&<button aria-label={'Study next: '+t.name} onClick={()=>useUI.setState(s=>({nextByDate:{...s.nextByDate,[date]:t.id}}))}>Up next</button>}
              <button aria-label={(t.done?'Reopen ':'Complete ')+t.name} onClick={()=>void run({kind:'put',entry:{table:'tasks',value:{...t,done:!t.done}}})}>{t.done?'Reopen':'Done'}</button>
              {subject&&!t.done&&!active&&<button className="icon primary" aria-label={'Start '+t.name} onClick={()=>void begin(subject,t)}><Play/></button>}
            </div>
          </article>
        })}
        {!column.items.length&&<p className="muted">{column.name==='Done'?'No completed blocks yet.':'No blocks here.'}</p>}
      </section>)}</div>
      {notes?.text&&<p className="daily-note">{notes.text}</p>}
    </>}
    {view==='Day'&&<div className="planner-layout">
      <section className="panel planner-panel"><div className="planner-caption"><span>Time</span><span>Planned</span><span>Actual</span></div>
      <div className="planner-scroll" ref={ref}><div className="planner-grid" style={{height:gridHeight}}>
        <div className="hour-lines">{Array.from({length:24},(_,i)=><div key={i} style={{top:i*hourHeight}}><span>{hm(i*60)}</span></div>)}</div>
        <div className="plan-lane" onDragOver={e=>e.preventDefault()} onDrop={drop}>
          {Array.from({length:144},(_,i)=><button className="slot" key={i} aria-label={'Plan at '+hm(i*10)} tabIndex={i===54?0:-1} onClick={()=>planBlock(i*10)} onKeyDown={e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();const target=e.key==='ArrowUp'?e.currentTarget.previousElementSibling:e.currentTarget.nextElementSibling;if(target instanceof HTMLButtonElement)target.focus()}} style={{top:i*10*px,height:10*px}}/>)}
          {tasks.map(t=><button key={t.id} className={'block planned '+(t.done?'done':'')} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',t.id)} onClick={()=>setEdit(t)} style={{top:t.start*px,height:t.duration*px-2,'--block-color':data.subjects.find(s=>s.id===t.subjectId)?.color??'#e9a64d'} as CSSProperties} title={t.name+' · '+hm(t.start)+'–'+hm(t.start+t.duration)}><span>{t.priority==='High'?'◆ ':''}{t.name}</span><small>{hm(t.start)} · {t.duration}m</small><span className="resize-grip" title="Drag to resize" onPointerDown={e=>{
            e.stopPropagation();e.preventDefault();const origin=e.clientY;const grip=e.currentTarget;const block=grip.parentElement;if(!block)return
            grip.setPointerCapture(e.pointerId)
            const size=(y:number)=>Math.max(10,Math.min(1440-t.start,t.duration+Math.round((y-origin)/(10*px))*10))
            grip.onpointermove=event=>{block.style.height=(size(event.clientY)*px-2)+'px'}
            grip.onpointerup=event=>{grip.onpointermove=null;grip.onpointerup=null;void run({kind:'put',entry:{table:'tasks',value:{...t,duration:size(event.clientY)}}})}
          }} onClick={e=>e.stopPropagation()}/></button>)}
        </div>
                {Date.now()>=start&&Date.now()<end&&<div className="now-line" style={{top:minuteAt(Date.now())*px}}><span>Now</span></div>}
        <div className="actual-lane">{actual.map(item=><button className="block actual" key={item.session.id+'-'+item.index} style={{top:minuteAt(item.start)*px,height:Math.max(8,(minuteAt(item.end)-minuteAt(item.start))*px),borderColor:data.subjects.find(s=>s.id===item.session.subjectId)?.color}} onClick={()=>setRecord(item.session)} title={localTime(item.start,settings.zone)+' · '+duration(item.end-item.start)}>{data.subjects.find(s=>s.id===item.session.subjectId)?.name??'Study session'}</button>)}</div>
      </div></div></section>
      <Panel title="Study blocks">{tasks.length?tasks.map(t=>{
        const subject=data.subjects.find(s=>s.id===t.subjectId&&!s.archived)
        const recorded=data.sessions.filter(s=>s.taskId===t.id&&s.kind==='study').flatMap(s=>s.segments).reduce((n,s)=>n+s.ms,0)
        return <div key={t.id}><div className="list-row task-row" style={{'--subject-color':subject?.color??'#e9a64d'} as CSSProperties}><input type="checkbox" checked={t.done} aria-label={'Complete '+t.name} onChange={()=>void run({kind:'put',entry:{table:'tasks',value:{...t,done:!t.done}}})}/><button className="quiet task-name" onClick={()=>setEdit(t)}>{t.priority==='High'?'◆ ':''}{t.name}<small>{hm(t.start)} · {subject?.name??'No subject'} · {t.priority} · {duration(recorded)} logged{t.deadline?' · Due '+t.deadline:''}</small></button>{subject&&!t.done&&state.active?.taskId!==t.id&&<button className="icon" aria-label={'Start '+t.name} onClick={()=>void begin(subject,t)}><Play/></button>}</div>{t.checklist?.map((item,index)=><label key={index} className="check-label task-check"><input type="checkbox" checked={item.done} onChange={()=>void run({kind:'put',entry:{table:'tasks',value:{...t,checklist:t.checklist?.map((check,position)=>position===index?{...check,done:!check.done}:check)}}})}/>{item.text}</label>)}</div>
      }):<Empty>Choose a time on the grid to schedule your first block.</Empty>}{notes?.text&&<p className="daily-note">{notes.text}</p>}</Panel>
    </div>}
    {view==='Week'&&<div className="week-planner">{dates.map(d=><Panel key={d} title={formDate(d)} action={<button className="icon" aria-label={'Open '+d} onClick={()=>{setDate(d);setView('Day')}}><ChevronRight/></button>}>{tasksFor(state,d).map(t=><button className="row-button" key={t.id} onClick={()=>setEdit(t)}><span>{t.name}</span><small>{hm(t.start)}</small></button>)}{!tasksFor(state,d).length&&<Empty>No blocks planned</Empty>}</Panel>)}</div>}
    {view==='Month'&&<CalendarPage state={state} openDay={()=>setView('Day')}/>}
    {edit!==undefined&&<TaskEditor state={state} value={edit} date={date} minute={minute} close={()=>setEdit(undefined)}/>}
    {record&&<SessionEditor state={state} value={record} date={date} close={()=>setRecord(null)}/>}
    {notesOpen&&<Modal title="Daily notes" onClose={()=>setNotesOpen(false)}><form onSubmit={async e=>{const f=val(e);if(await run({kind:'put',entry:{table:'notes',value:{id:date,text:str(f,'notes')}}}))setNotesOpen(false)}}><label>{formDate(date)}<textarea name="notes" defaultValue={notes?.text}/></label><footer className="actions"><Submit/></footer></form></Modal>}
    {template&&<Modal title="Copy schedule" onClose={()=>setTemplate(false)}><form onSubmit={async event=>{
      const f=val(event)
      const source=str(f,'source')
      if(source===date){useUI.getState().setError('Choose a different source date.');return}
      const copy=tasksFor(state,source).filter(t=>!f.has('unfinished')||!t.done)
      for(const t of copy)if(!await run({kind:'put',entry:{table:'tasks',value:{...t,id:t.id.slice(0,63)+'~'+date,date,done:false,repeat:'None'}}}))return
      setTemplate(false)
    }}><label>Copy blocks from<input type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" name="source" defaultValue={datePlus(date,-1)} required/></label><label className="check-label"><input type="checkbox" name="unfinished"/> Only unfinished blocks</label><footer className="actions"><Submit>Copy to {date}</Submit></footer></form></Modal>}
  </>
}
export function CalendarGrid({state,date,select}:{state:Snapshot;date:string;select:(date:string)=>void}){
  const month=date.slice(0,7)
  const first=month+'-01'
  const weekday=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7
  const days=Array.from({length:42},(_,i)=>datePlus(first,i-weekday))
  const slices=split(state.data.sessions.filter(s=>s.kind==='study'),state.settings)
  const today=studyDay(Date.now(),state.settings)
  return <div className="calendar panel">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><div className="weekday" key={d}>{d}</div>)}{days.map(d=>{
    const study=slices.filter(s=>s.date===d).reduce((n,s)=>n+s.ms,0)
    const plan=tasksFor(state,d).reduce((n,t)=>n+t.duration*60000,0)
    const exams=state.data.exams.filter(e=>e.date===d)
    const deadlines=state.data.tasks.filter(t=>t.deadline===d&&!t.done)
    return <button key={d} onClick={()=>select(d)} className={'calendar-day '+(d===date?'active ':'')+(d.startsWith(month)?'':'out-month')}><strong>{Number(d.slice(-2))}</strong><small>{study?duration(study):d<=today?'0m':''}</small><Pair planned={plan} actual={study} max={state.settings.daily*60000}/>{exams.map(e=><span key={e.id} className="exam-chip">{e.name}</span>)}{deadlines.map(t=><span key={t.id} className="exam-chip">{t.name}</span>)}</button>
  })}</div>
}
function CalendarPage({state,openDay}:{state:Snapshot;openDay:()=>void}){
  const date=useUI(s=>s.date)
  const setDate=useUI(s=>s.setDate)
  const [edit,setEdit]=useState<Session|null>(null)
  const month=new Date(date.slice(0,7)+'-01T12:00:00Z')
  const advance=(value:number)=>{const next=new Date(month);next.setUTCMonth(next.getUTCMonth()+value);setDate(next.toISOString().slice(0,10))}
  const logs=[...new Map(split(state.data.sessions,state.settings).filter(s=>s.date===date).map(s=>[s.session.id,s.session])).values()]
  return <><Heading title="Calendar" detail={month.toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})} actions={<><button onClick={()=>void run({kind:'file',action:'ics-import'})}>Import ICS</button><button onClick={()=>void run({kind:'file',action:'ics-export'})}>Export ICS</button></>}/>
  <div className="toolbar"><button className="icon" aria-label="Previous month" onClick={()=>advance(-1)}><ChevronLeft/></button><button className="icon" aria-label="Next month" onClick={()=>advance(1)}><ChevronRight/></button><button onClick={()=>setDate(studyDay(Date.now(),state.settings))}>Today</button></div>
  <CalendarGrid state={state} date={date} select={setDate}/>
  <Panel title={formDate(date)} action={<button onClick={openDay}>Open day</button>}><SessionRows state={state} sessions={logs} onEdit={setEdit}/></Panel>
  {edit&&<SessionEditor state={state} value={edit} date={date} close={()=>setEdit(null)}/>}</>
}


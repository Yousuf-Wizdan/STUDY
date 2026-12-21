import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type FormEvent } from 'react'
import { X, Play, Pause, Square, ChevronRight, TimerReset } from 'lucide-react'
import type { Session, Snapshot, Subject } from '../shared/model'
import { categories } from '../shared/model'
import { display, duration, localTime, split, studyDay, total, wallTime } from '../shared/time'
import { begin, run, useUI } from './store'

export function useClockPump(state:Snapshot|null){
  useEffect(()=>{
    const anchor=performance.now()
    const tick=()=>{
      const elapsed=(state?.elapsed??0)+(state?.running?performance.now()-anchor:0)
      const ms=Math.floor(state?.target?Math.min(state.target,elapsed):elapsed)
      const before=useUI.getState().clockMs
      if(Math.floor(ms/1000)!==Math.floor(before/1000)||!state?.running&&ms!==before)useUI.setState({clockMs:ms})
    }
    useUI.setState({clockMs:state?.elapsed??0})
    if(!state?.running)return
    const id=window.setInterval(tick,250)
    const visible=()=>{if(!document.hidden)tick()}
    document.addEventListener('visibilitychange',visible)
    return()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',visible)}
  },[state])
}
export function useElapsed(){return useUI(s=>s.clockMs)}
export function Heading({title,detail,actions}:{title:string;detail?:string;actions?:ReactNode}){
  return <header className="page-heading"><div>{detail&&<div className="eyebrow">{detail}</div>}<h1>{title}</h1></div><div className="actions">{actions}</div></header>
}
export function Panel({title,children,action,classes=''}:{title:string;children:ReactNode;action?:ReactNode;classes?:string}){
  return <section className={'panel '+classes}><header className="panel-head"><h2>{title}</h2>{action}</header>{children}</section>
}
export function Empty({children}:{children:ReactNode}){return <div className="empty">{children}</div>}
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{const dialog=ref.current;dialog?.showModal();return()=>dialog?.close()},[])
  return <dialog ref={ref} onCancel={event=>{event.preventDefault();onClose()}} aria-label={title}><header className="panel-head"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={onClose}><X/></button></header>{children}</dialog>
}
export function Submit({children='Save'}:{children?:ReactNode}){return <button className="primary" type="submit">{children}</button>}
export const val=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();return new FormData(event.currentTarget)}
export const str=(form:FormData,key:string)=>String(form.get(key)??'')
export const num=(form:FormData,key:string)=>Number(form.get(key)??0)
export const formDate=(date:string)=>new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})
export function Goal({value,max,label}:{value:number;max:number;label:string}){
  return <div className="goal"><div className="goal-label"><span>{label}</span><span>{max?Math.round(value/max*100)+'%':'No goal'}</span></div><div className="goal-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(1,max,value)} aria-valuenow={value}><i style={{width:Math.min(100,max?value/max*100:0)+'%'}}/></div></div>
}
export function Pair({planned,actual,max}:{planned:number;actual:number;max?:number}){
  const scale=Math.max(planned,actual,max??0,1)
  return <div className="pair" aria-label={'Planned '+duration(planned)+', studied '+duration(actual)}><span style={{width:planned/scale*100+'%'}}/><i style={{width:actual/scale*100+'%'}}/></div>
}
export function TimerActions({state,compact=false}:{state:Snapshot;compact?:boolean}){
  const route=useUI(s=>s.route)
  if(state.active?.status==='interrupted')return <button onClick={()=>{route('Study Timer');if(compact)void run({kind:'window',action:'main'})}}><TimerReset/> Recovery</button>
  const needsSubject=!state.active&&!state.data.subjects.some(s=>!s.archived)
  const startLabel=needsSubject?'Open study timer':'Start'
  return <><button className="primary" aria-label={state.running?'Pause':state.active?'Resume':startLabel} onClick={()=>{if(needsSubject){route('Study Timer');if(compact)void run({kind:'window',action:'main'});return}void run({kind:'toggle'})}}>{state.running?<Pause/>:<Play/>}{!compact&&(state.running?'Pause':state.active?'Resume':startLabel)}</button>
  {state.active&&<button aria-label="Finish" onClick={()=>void run({kind:'finish'})}><Square/>{!compact&&'Finish'}</button>}</>
}
export function SubjectPicker({state,allowIdle=true}:{state:Snapshot;allowIdle?:boolean}){
  return <select aria-label="Switch subject" value={state.active?.subjectId??''} onChange={e=>{const subject=state.data.subjects.find(s=>s.id===e.target.value);if(subject)void begin(subject)}}>
    {allowIdle&&<option value="" disabled>Choose subject</option>}
    {state.data.subjects.filter(s=>!s.archived).sort((a,b)=>a.order-b.order).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
  </select>
}
export function SubjectRows({state,onEdit}:{state:Snapshot;onEdit?:(subject:Subject)=>void}){
  const elapsed=useElapsed()
  const today=studyDay(Date.now(),state.settings)
  const slices=split(state.data.sessions.filter(s=>s.kind==='study'),state.settings).filter(s=>s.date===today)
  const subjects=state.data.subjects.filter(s=>!s.archived).sort((a,b)=>a.order-b.order)
  return <div>{subjects.map(subject=>{
    const ms=slices.filter(s=>s.session.subjectId===subject.id).reduce((sum,s)=>sum+s.ms,0)+(state.active?.subjectId===subject.id&&state.active.kind==='study'?elapsed:0)
    const selected=state.active?.subjectId===subject.id
    return <div className={'subject-row '+(selected?'selected':'')} key={subject.id}>
            {selected?<span className="subject-indicator" title={state.running?'Running':state.active?.status} aria-label={state.running?'Running':state.active?.status}><i className="dot" style={{background:subject.color}}/></span>:<button className="icon subject-play" aria-label={'Start '+subject.name} style={{borderLeft:"4px solid "+subject.color}} onClick={()=>void begin(subject)}><Play/></button>}
      <div className="subject-label"><strong>{subject.name}</strong><small>{subject.code||'Study subject'}</small></div>
      <div className="right-number">{duration(ms)}<small>{subject.target?'of '+duration(subject.target*60000):'No target'}</small>{subject.target>0&&<div className='subject-progress' title={Math.round(ms/(subject.target*60000)*100)+'% of target'}><i style={{width:Math.min(100,ms/(subject.target*60000)*100)+'%',background:subject.color}}/></div>}</div>
      {onEdit&&<button className="icon quiet" aria-label={'Edit '+subject.name} onClick={()=>onEdit(subject)}><ChevronRight/></button>}
    </div>
  })}</div>
}
export function SubjectEditor({value,state,close}:{value:Subject|null;state:Snapshot;close:()=>void}){
  return <Modal title={value?'Edit subject':'New subject'} onClose={close}><form onSubmit={async event=>{
    const f=val(event)
    if(await run({kind:'put',entry:{table:'subjects',value:{id:value?.id??crypto.randomUUID(),name:str(f,'name'),code:str(f,'code'),color:str(f,'color'),target:num(f,'target'),order:num(f,'order'),archived:value?.archived??false}}}))close()
  }}>
    <label>Subject name<input name="name" required maxLength={160} defaultValue={value?.name} autoFocus/></label>
    <div className="form-grid"><label>Short code or icon<input name="code" maxLength={12} defaultValue={value?.code}/></label><label>Color<input name="color" type="color" defaultValue={value?.color??'#c7ed52'}/></label><label>Daily target (minutes)<input type="number" name="target" min="0" max="1440" defaultValue={value?.target??60}/></label><label>Sort order<input type="number" name="order" defaultValue={value?.order??state.data.subjects.length}/></label></div>
    <footer className="actions">{value&&<><button type="button" onClick={async()=>{if(await run({kind:'put',entry:{table:'subjects',value:{...value,archived:!value.archived}}}))close()}}>{value.archived?'Unarchive':'Archive'}</button><button type="button" className="danger" onClick={async()=>{if(confirm('Delete this subject?')&&await run({kind:'remove',table:'subjects',id:value.id}))close()}}>Delete</button></>}<Submit/></footer>
  </form></Modal>
}
export function SessionEditor({value,state,date,close}:{value:Session|null;state:Snapshot;date:string;close:()=>void}){
  const first=value?.segments[0]?.start
  const [segments,setSegments]=useState(value?.segments.length??1)
  return <Modal title={value?'Correct session':'Log study session'} onClose={close}><form onSubmit={async event=>{
    const f=val(event)
    const intervals=Array.from({length:segments},(_,index)=>{
      const [hours,minutes]=str(f,'time'+index).split(':').map(Number)
            const date=str(f,'date'+index)
      const original=value?.segments[index]?.start
      const originalDate=original===undefined?null:new Intl.DateTimeFormat('sv-SE',{timeZone:state.settings.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(original)
      const start=original!==undefined&&date===originalDate&&str(f,'time'+index)===localTime(original,state.settings.zone)?original:wallTime(date,hours*60+minutes,state.settings.zone)
      return {start,ms:Math.round(num(f,'seconds'+index)*1000)}
    }).sort((a,b)=>a.start-b.start)
    if(intervals.some((item,index)=>index>0&&intervals[index-1].start+intervals[index-1].ms>item.start)){useUI.getState().setError('Session intervals overlap.');return}
    if(await run({kind:'put',entry:{table:'sessions',value:{id:value?.id??crypto.randomUUID(),subjectId:str(f,'subject'),category:str(f,'category'),notes:str(f,'notes'),taskId:value?.taskId??null,topicId:value?.topicId??null,kind:value?.kind??'study',source:'manual',segments:intervals}}}))close()
  }}>
    <div className="form-grid"><label>Subject<select name="subject" required defaultValue={value?.subjectId}>{state.data.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Category<input name="category" list="session-categories" required defaultValue={value?.category??'New syllabus'}/><datalist id="session-categories">{categories.map(c=><option key={c}>{c}</option>)}</datalist></label></div>
    {Array.from({length:segments},(_,index)=>{
      const piece=value?.segments[index]
      const zoned=piece?new Intl.DateTimeFormat('sv-SE',{timeZone:state.settings.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(piece.start):date
      return <div className="form-grid triple" key={index}><label>Date<input name={'date'+index} type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" required defaultValue={zoned}/></label><label>Start<input name={'time'+index} type="text" inputMode="numeric" placeholder="HH:MM" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" required defaultValue={piece?localTime(piece.start,state.settings.zone):first?localTime(first,state.settings.zone):'09:00'}/></label><label>Seconds<input name={'seconds'+index} type="number" required min=".001" step=".001" max="604800" defaultValue={piece?piece.ms/1000:1800}/></label></div>
    })}
    <div className="actions"><button type="button" onClick={()=>setSegments(segments+1)}>Add interval</button>{segments>1&&<button type="button" onClick={()=>setSegments(segments-1)}>Remove last</button>}</div>
    <label>Notes<textarea name="notes" defaultValue={value?.notes}/></label>
    <footer className="actions">{value&&<button type="button" className="danger" onClick={async()=>{if(confirm('Delete this session?')&&await run({kind:'remove',table:'sessions',id:value.id}))close()}}>Delete</button>}<Submit/></footer>
  </form></Modal>
}
export function SessionRows({state,sessions,onEdit}:{state:Snapshot;sessions:Session[];onEdit:(session:Session)=>void}){
  if(!sessions.length)return <Empty>No sessions to show. Finish a session or log one in Study Timer.</Empty>
  return <div>{sessions.map(s=><button className="row-button" key={s.id} onClick={()=>onEdit(s)}>
    <i className="dot" style={{background:state.data.subjects.find(x=>x.id===s.subjectId)?.color}}/>
    <span><strong>{s.kind==='break'?'Break':state.data.subjects.find(x=>x.id===s.subjectId)?.name??'Deleted subject'}</strong><small>{s.category} · {s.source==='manual'?'Manual':localTime(s.segments[0].start,state.settings.zone)}</small></span>
    <span className="right-number">{duration(total(s.segments))}</span><ChevronRight/>
  </button>)}</div>
}
export function Recovery({state}:{state:Snapshot}){
  const [minutes,setMinutes]=useState('')
  return <section className="notice"><strong>Session interrupted</strong><p>{display(state.elapsed)} confirmed. Review the gap before continuing.</p>
  <div className="actions"><button className="primary" onClick={()=>void run({kind:'recover',action:'resume'})}>Exclude gap & resume</button><button onClick={()=>void run({kind:'recover',action:'keep',addMinutes:minutes===''?undefined:Number(minutes)})}>Keep gap & resume</button><button onClick={()=>void run({kind:'recover',action:'finish'})}>Save confirmed time</button><button className="danger" onClick={()=>{if(confirm('Discard the interrupted session?'))void run({kind:'recover',action:'discard'})}}>Discard</button></div>
  <label>Credit only part of the gap (minutes)<input type="number" min="0" max="1440" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label></section>
}


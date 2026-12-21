import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart3, CalendarDays, CalendarRange, Menu, PanelTopClose, Play, Crosshair, GraduationCap, LayoutDashboard, Maximize2, Minimize2, Moon, PanelTop, Search, Settings2, Sun, Timer, Users, Trophy, X } from 'lucide-react'
import type { Snapshot } from '../shared/model'
import { display } from '../shared/time'
import { pages, type Page, begin, run, useNextBlock, useUI } from './store'
import { Modal, SubjectPicker, TimerActions, useClockPump, useElapsed } from './ui'
import { Focus, Study, Today } from './study'
import { CalendarPage, Planner } from './planner'
import { lazy, Suspense } from 'react'
import { StudyGroups, useCloud } from './cloud'
const Analytics=lazy(()=>import('./analytics').then(module=>({default:module.Analytics})))
import { Syllabus } from './exams'
import { FocusLimits } from './focus-limits'
import { SettingsPage } from './settings'
import './style.css'
import './patch.css'
import brandIcon from '../../resources/icon.svg'
const miniWindow=new URLSearchParams(location.search).get('view')==='mini'
const icons={Today:LayoutDashboard,'Study Timer':Timer,Planner:CalendarRange,Calendar:CalendarDays,Analytics:BarChart3,Syllabus:GraduationCap,'Focus Mode':Crosshair,Settings:Settings2,"Study Groups":Users,Leaderboard:Trophy}
function Mark(){return <img className="mark" src={brandIcon} alt=""/>}
function Palette({state}:{state:Snapshot}){
  const [query,setQuery]=useState('')
  const [index,setIndex]=useState(0)
  const route=useUI(s=>s.route)
  const close=()=>useUI.getState().setPalette(false)
  const items=[
    ...pages.filter(page=>page!=='Study Groups'&&page!=='Leaderboard').map(page=>({label:'Go to '+page,subtitle:'Navigation',action:()=>page==='Focus Mode'?void run({kind:'window',action:'focus'}):route(page)})),
    {label:'Toggle mini timer',subtitle:'Window',action:()=>void run({kind:'window',action:'mini'})},
    ...state.data.subjects.filter(s=>!s.archived).map(s=>({label:'Start '+s.name,subtitle:s.code||'Subject',action:()=>void begin(s)})),
    ...state.data.tasks.map(t=>({label:'Open '+t.name,subtitle:t.date,action:()=>{useUI.getState().setDate(t.date);route('Planner')}}))
  ].filter(x=>(x.label+' '+x.subtitle).toLowerCase().includes(query.trim().toLowerCase())).slice(0,30)
  const choose=(n:number)=>{if(items[n]){items[n].action();close()}}
  useEffect(()=>{document.querySelector('.palette-option.selected')?.scrollIntoView({block:'nearest'})},[index])
  return <Modal title="Search Studyline" onClose={close}><div className="palette" onKeyDown={e=>{
    if(e.key==='ArrowDown'){e.preventDefault();setIndex(i=>Math.min(items.length-1,i+1))}
    if(e.key==='ArrowUp'){e.preventDefault();setIndex(i=>Math.max(0,i-1))}
    if(e.key==='Enter'&&e.target instanceof HTMLInputElement){e.preventDefault();choose(index)}
  }}><input autoFocus aria-label="Search pages, actions, subjects, and tasks" placeholder="Search pages, actions, subjects and tasks…" value={query} onChange={e=>{setQuery(e.target.value);setIndex(0)}}/>
  <div className="palette-results">{items.map((item,i)=><button key={item.label+item.subtitle+i} className={'palette-option '+(i===index?'selected':'')} onClick={()=>choose(i)}><span>{item.label}</span><small>{item.subtitle}</small></button>)}{!items.length&&<p className="muted">No matches. Try a page, subject or task name.</p>}</div></div></Modal>
}
function Mini({state}:{state:Snapshot}){
  const elapsed=useElapsed()
  const [expanded,setExpanded]=useState(window.innerHeight>170)
  useEffect(()=>{const resize=()=>setExpanded(window.innerHeight>170);window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[])
  const subject=state.data.subjects.find(s=>s.id===state.active?.subjectId)
  const task=state.data.tasks.find(t=>t.id===state.active?.taskId)
  return <div className="mini"><div className="mini-title"><Mark/><strong>{subject?.name??'Studyline'}</strong><button className="icon" title="Open Studyline" aria-label="Open Studyline" onClick={()=>void run({kind:'window',action:'main'})}><PanelTop/></button><button className="icon" title={expanded?"Compact mini timer":"Expand mini timer"} aria-label={expanded?'Compact mini timer':'Expand mini timer'} onClick={()=>void run({kind:'window',action:'expand-mini'})}>{expanded?<Minimize2/>:<Maximize2/>}</button><button className="icon" title="Close window and keep timing" aria-label="Close mini timer" onClick={()=>void run({kind:'window',action:'close-mini'})}><X/></button></div>
    <div className="mini-body"><div><div className="mini-clock">{display(state.target?Math.max(0,state.target-elapsed):elapsed)}</div><small>{task?.name??(state.active?.kind==='break'?'Break':state.active?.status??'Ready')}</small></div><div className="actions"><TimerActions compact state={state}/></div></div>
    {expanded&&<div className="mini-expanded"><SubjectPicker state={state}/><label className="check-label"><input type="checkbox" checked={state.settings.top} onChange={()=>void run({kind:'settings',value:{...state.settings,top:!state.settings.top}})}/> Always on top</label></div>}
  </div>
}
function SessionBar({state}:{state:Snapshot}){
  const ms=useElapsed()
  const route=useUI(s=>s.route)
  const next=useNextBlock(state)
  const previous=state.data.sessions.filter(s=>s.kind==='study').at(-1)?.subjectId
  const subject=next?.subject??state.data.subjects.find(s=>s.id===state.active?.subjectId)??state.data.subjects.find(s=>s.id===previous&&!s.archived)??state.data.subjects.filter(s=>!s.archived).sort((a,b)=>a.order-b.order)[0]
  const task=next?.task??state.data.tasks.find(t=>t.id===state.active?.taskId)
  return <div className="session-bar"><button className="quiet session-identity" onClick={()=>route('Study Timer')}><i className={'dot '+(state.running?'running':'')} style={{background:subject?.color}}/><span><strong>{subject?.name??'No subject selected'}</strong><small role="status">{task?.name??(state.active?.kind==='break'?'Break':state.active?.status??(subject?'Ready to study':'Add a subject in Study Timer'))}</small></span></button><div className="session-controls"><span className="bar-clock">{display(state.target?Math.max(0,state.target-ms):ms)}</span>{next?<button className="primary" onClick={()=>void begin(next.subject,next.task)}><Play/> Start</button>:<TimerActions state={state}/>}{state.active&&<SubjectPicker state={state}/>}<button className="icon" title="Toggle mini timer" aria-label="Toggle mini timer" onClick={()=>void run({kind:'window',action:'mini'})}><PanelTop/></button></div></div>
}
function ClockPump(){useClockPump(useUI(s=>s.state));return null}
function App(){
  const cloud=useCloud()
  const state=useUI(s=>s.state)
  const page=useUI(s=>s.page)
  const palette=useUI(s=>s.palette)
  const error=useUI(s=>s.error)
  const {route,setPalette,setError,accept}=useUI.getState()
  useEffect(()=>{
    const unwatch=window.studyline.watch(accept)
    const unpalette=window.studyline.palette(()=>setPalette(true))
    window.studyline.read().then(accept,error=>setError(String(error)))
    return()=>{unwatch();unpalette()}
  },[accept,setPalette,setError])
  useEffect(()=>{
    const keys=(event:KeyboardEvent)=>{
      if(miniWindow)return
      if(event.ctrlKey&&(event.key.toLowerCase()==='k'||event.shiftKey&&event.key.toLowerCase()==='p')){event.preventDefault();document.getElementById('more-pages')?.hidePopover();setPalette(!palette)}
      if(event.key==='Escape'&&state?.focus&&!palette&&!document.querySelector('dialog[open]')){event.preventDefault();void run({kind:'window',action:'focus'})}
    }
    window.addEventListener('keydown',keys)
    return()=>window.removeEventListener('keydown',keys)
  },[palette,setPalette,state?.focus])
  useEffect(()=>{
    if(!state)return
    document.documentElement.dataset.theme=state.settings.theme
    document.documentElement.dataset.accent=state.settings.accent
    document.documentElement.dataset.font=state.settings.font
  },[state])
  if(!state)return <div className="empty">{error||'Opening Studyline…'}</div>
  const views={Today, 'Study Timer':Study, Planner, Calendar:CalendarPage, Analytics, Syllabus, Settings:SettingsPage}
  const View=page==='Focus Mode'||page==='Study Groups'||page==='Leaderboard'?Study:views[page]
  const visiblePages=pages.filter(p=>((p!=='Study Groups'&&p!=='Leaderboard')||cloud.state?.configured))
  const primary:Page[]=['Today','Study Timer','Planner']
  function tab(p:Page){
    const Icon=icons[p]
    return <button key={p} className={page===p?'nav active':'nav'} title={p} aria-label={p} aria-current={page===p?'page':undefined} onClick={()=>navigate(p)}><Icon/><span>{p}</span></button>
  }
  const dismissible=error&&<div className="error-banner" role="alert">{error}<button className="icon" aria-label="Dismiss error" onClick={()=>setError('')}><X/></button></div>
  if(miniWindow)return <><Mini state={state}/>{dismissible}</>
  if(state.focus)return <><Focus state={state} exit={()=>void run({kind:'window',action:'focus'})}/><div className="focus-limits"><FocusLimits state={state}/></div></>
  function navigate(next:Page){
    document.getElementById('more-pages')?.hidePopover()
    if(next==='Focus Mode')void run({kind:'window',action:'focus'})
    else {route(next);document.querySelector('main')?.scrollTo(0,0)}
  }
  return <div className={'shell '+(state.settings.collapsed?'collapsed':'')+(['Study Timer','Today'].includes(page)?' timer-page':'')}>
    <header className="titlebar"><div className="wordmark"><Mark/> Studyline</div>
      <nav className="tabs" aria-label="Studyline">
        {primary.map(tab)}
        <button className={'more-toggle nav '+(!primary.includes(page)?'active':'')} aria-label="More" popoverTarget="more-pages"><Menu/><span>More</span></button>
        <div id="more-pages" popover="auto">
          {visiblePages.filter(p=>!primary.includes(p)).map(tab)}
          <button className="nav" onClick={()=>void run({kind:'settings',value:{...state.settings,collapsed:!state.settings.collapsed}})}><PanelTopClose/>{state.settings.collapsed?'Show tab labels':'Compact tabs'}</button>
        </div>
      </nav>
      <button aria-label="Search Studyline" className="search-button" onClick={()=>setPalette(true)}><Search/><span>Search Studyline</span><kbd>Ctrl K</kbd></button><button className="theme-toggle" aria-label={state.settings.theme==='Light'?'Switch to dark theme':'Switch to light theme'} title={state.settings.theme==='Light'?'Dark theme':'Light theme'} onClick={()=>void run({kind:'settings',value:{...state.settings,theme:state.settings.theme==='Light'?'Dark':'Light'}})}>{state.settings.theme==='Light'?<Moon/>:<Sun/>}</button></header>
    {page!=="Study Timer"&&page!=="Today"&&<SessionBar state={state}/>}
    <main key={page}><div className="content"><Suspense fallback={<p className="muted">Loading analytics…</p>}>{page==="Study Groups"||page==="Leaderboard"?<StudyGroups cloud={cloud} snapshot={state} ranking={page==="Leaderboard"}/>:<View state={state}/>}</Suspense></div></main>
    {state.guard!=='off'&&<div className="limit-footer"><FocusLimits state={state}/></div>}
    {palette&&<Palette state={state}/>}
    {dismissible}
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><ClockPump/><App/></React.StrictMode>)

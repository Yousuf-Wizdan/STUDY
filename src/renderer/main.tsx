import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart3, CalendarRange, Ellipsis, PanelTopClose, Maximize2, Minimize2, PanelTop, Search, Settings, Sun, Timer, X } from 'lucide-react'
import type { Snapshot } from '../shared/model'
import { display } from '../shared/time'
import { pages, type Page, begin, run, useUI } from './store'
import { Modal, SubjectPicker, TimerActions, useClockPump, useElapsed } from './ui'
import { Focus, Today, linkedTask } from './study'
import { Planner } from './planner'
import { Progress } from './progress'
import { StudyGroups, useCloud } from './cloud'

import { FocusLimits } from './focus-limits'
import { SettingsPage } from './settings'
import './style.css'
import './ultra.css'
const miniWindow=new URLSearchParams(location.search).get('view')==='mini'
const primary=['Today','Planner','Progress'] as const
const icons={Today:Sun,Planner:CalendarRange,Progress:BarChart3}
function Mark(){return <svg className="mark" viewBox="0 0 96 96" aria-hidden="true">
  <path fill="currentColor" d="M10 24q18-4 34 7v46Q28 67 10 70zm76 0q-18-4-34 7v46q16-10 34-7z"/>
  <path fill="none" stroke="var(--canvas)" strokeWidth="5" strokeLinecap="round" d="M20 37l14 4m-14 9 14 4m28-13 14-4m-14 17 14-4"/>
</svg>}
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
  const task=linkedTask(state,state.active?.taskId)
  return <div className="mini"><div className="mini-title"><Mark/><strong>{subject?.name??'Studyline'}</strong><button className="icon" title="Open Studyline" aria-label="Open Studyline" onClick={()=>void run({kind:'window',action:'main'})}><PanelTop/></button><button className="icon" title={expanded?"Compact mini timer":"Expand mini timer"} aria-label={expanded?'Compact mini timer':'Expand mini timer'} onClick={()=>void run({kind:'window',action:'expand-mini'})}>{expanded?<Minimize2/>:<Maximize2/>}</button><button className="icon" title="Close window and keep timing" aria-label="Close mini timer" onClick={()=>void run({kind:'window',action:'close-mini'})}><X/></button></div>
    <div className="mini-body"><div><div className="mini-clock">{display(state.target?Math.max(0,state.target-elapsed):elapsed)}</div><small>{task?.name??(state.active?.kind==='break'?'Break':state.active?.status??'Ready')}</small></div><div className="actions"><TimerActions compact state={state}/></div></div>
    {expanded&&<div className="mini-expanded"><SubjectPicker state={state}/><label className="check-label"><input type="checkbox" checked={state.settings.top} onChange={()=>void run({kind:'settings',value:{...state.settings,top:!state.settings.top}})}/> Always on top</label></div>}
  </div>
}
function ReturnTimer({state}:{state:Snapshot}){
  const ms=useElapsed()
  return <button className="quiet return-time" title="Return to timer" onClick={()=>useUI.getState().route('Today')}><Timer/>{display(state.target?Math.max(0,state.target-ms):ms)}</button>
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
  const current=page==='Analytics'||page==='Syllabus'||page==='Mock tests'?'Progress':page
  function tab(p:typeof primary[number]){
    const Icon=icons[p]
    return <button key={p} className={current===p?'nav active':'nav'} title={p} aria-label={p} aria-current={current===p?'page':undefined} onClick={()=>navigate(p)}><Icon/><span>{p}</span></button>
  }
  const dismissible=error&&<div className="error-banner" role="alert">{error}<button className="icon" aria-label="Dismiss error" onClick={()=>setError('')}><X/></button></div>
  if(miniWindow)return <><Mini state={state}/>{dismissible}</>
  if(state.focus)return <><Focus state={state} exit={()=>void run({kind:'window',action:'focus'})}/><div className="focus-limits"><FocusLimits state={state}/></div></>
  function navigate(next:Page){
    document.getElementById('more-pages')?.hidePopover()
    if(next==='Focus Mode')void run({kind:'window',action:'focus'})
    else {route(next);document.querySelector('main')?.scrollTo(0,0)}
  }
  return <div className={'shell '+(state.settings.collapsed?'collapsed':'')}>
    <header className="titlebar">
      <div className="wordmark"><Mark/><span>Studyline</span></div>
      <nav className="tabs" aria-label="Studyline">{primary.map(tab)}</nav>
      <div className="utilities">
        {page!=='Today'&&state.active&&<ReturnTimer state={state}/>}
        <button aria-label="Search Studyline" title="Search · Ctrl+K" className="icon quiet" onClick={()=>setPalette(true)}><Search/></button>
        <button aria-label="Settings" title="Settings" className="icon quiet" onClick={()=>navigate('Settings')}><Settings/></button>
        <button className="icon quiet more-toggle" title="More" aria-label="More" popoverTarget="more-pages"><Ellipsis/></button>
        <div id="more-pages" popover="auto">
          <button className="nav" onClick={()=>navigate('Focus Mode')}>Focus Mode</button>
          <button className="nav" onClick={()=>{document.getElementById('more-pages')?.hidePopover();void run({kind:'window',action:'mini'})}}>Mini timer</button>
          {cloud.state?.configured&&(['Study Groups','Leaderboard'] as const).map(p=><button className="nav" key={p} onClick={()=>navigate(p)}>{p}</button>)}
          <button className="nav" onClick={()=>void run({kind:'settings',value:{...state.settings,collapsed:!state.settings.collapsed}})}><PanelTopClose/>{state.settings.collapsed?'Show tab labels':'Compact tabs'}</button>
        </div>
      </div>
    </header>
    <main key={page}><div className={'content '+(page==='Today'?'today-content':'')}>
      {page==='Today'?<Today state={state}/>:page==='Planner'?<Planner state={state}/>:page==='Settings'?<SettingsPage state={state}/>:
        page==='Study Groups'||page==='Leaderboard'?<StudyGroups cloud={cloud} snapshot={state} ranking={page==='Leaderboard'}/>:<Progress state={state}/>}
    </div></main>
    {state.guard!=='off'&&<div className="limit-footer"><FocusLimits state={state}/></div>}
    {palette&&<Palette state={state}/>}
    {dismissible}
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><ClockPump/><App/></React.StrictMode>)

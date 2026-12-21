import { useState, type ReactNode } from 'react'
import { Maximize2, PanelTop, Palette, Play, Plus, Coffee, BookOpen, Pause, Sparkles, Circle } from 'lucide-react'
import type { Snapshot } from '../shared/model'
import { display } from '../shared/time'
import { begin, run, useNextBlock } from './store'
import { Modal, TimerActions, useElapsed } from './ui'
import { CompanionArt, SceneChoices, scenes } from './companions'

const moods = {
  idle: ['Ready', Circle],
  studying: ['Studying', BookOpen],
  paused: ['Paused', Pause],
  break: ['On break', Coffee],
  happy: ['Task complete', Sparkles]
} as const

export function TimerScene({state,children,onAddSubject,celebrating=false}:{state:Snapshot;children?:ReactNode;onAddSubject?:()=>void;celebrating?:boolean}){
  const elapsed=useElapsed()
  const [picker,setPicker]=useState(false)
  const [chosen,setChosen]=useState<string|null>(null)
  const available=state.data.subjects.filter(s=>!s.archived).sort((a,b)=>a.order-b.order)
  const previous=state.data.sessions.filter(s=>s.kind==='study').at(-1)?.subjectId
  const next=useNextBlock(state)
  const queued=chosen?null:next?.task
  const ready=available.find(s=>s.id===(chosen??queued?.subjectId))??available.find(s=>s.id===previous)??available[0]
  const subject=state.data.subjects.find(s=>s.id===state.active?.subjectId)??ready
  const task=queued??state.data.tasks.find(t=>t.id===state.active?.taskId)
  const time=state.target?Math.max(0,state.target-elapsed):elapsed
  const caption = state.active?.status==='interrupted' ? (task?.name??'Review the gap before resuming')
    : state.active?.kind==='break' ? (state.running?'Next up · '+(task?.name??subject?.name??'Study session'):'Resume when you’re ready.')
    : state.active?.status==='paused' ? task?.name??state.active.category
    : state.running ? task?.name??state.active?.category??'Studying'
    : queued?.name??(subject ? state.settings.config.mode : 'Add a subject to start tracking your time.')
  const scene=state.settings.scene??'volt'
  const mood=celebrating?'happy':state.active?.kind==='break'?'break':state.active&&!state.running?'paused':state.running?'studying':'idle'
  const [status,Icon]=moods[mood]
  const label=mood==='break'&&!state.running?'Break paused':status
  return <section className="mochi-scene" aria-label="Study timer" data-scene={scene} data-mood={mood}>
    <div className="scene-banner" role="img" aria-label={scenes[scene].name+' · '+scenes[scene].place+' · '+label}>
      <CompanionArt scene={scene} mood={mood}/>
    </div>
    <div className="scene-tools">
      <button className="mochi-scene-switch" aria-label={'Choose timer theme, current theme '+scenes[scene].name} aria-haspopup="dialog" onClick={()=>setPicker(true)}><Palette/>{scenes[scene].name}</button>
      <div className="mochi-extra"><button className="quiet" onClick={()=>void run({kind:'window',action:'mini'})}><PanelTop/> Mini timer</button>{children}</div>
    </div>
    {picker&&<Modal title="Choose timer theme" onClose={()=>setPicker(false)}>
      <SceneChoices scene={scene} onSelect={async key=>{
        setPicker(false)
        await run({kind:'settings',value:{...state.settings,scene:key==='volt'?null:key}})
      }}/>
    </Modal>}
    <div className="mochi-scene-content">
      <div className="mochi-subject"><span className="session-mood" role="status"><Icon aria-hidden="true"/>{label}</span>{available.length?<select aria-label="Study subject" value={subject?.id??''} onChange={event=>{const next=available.find(s=>s.id===event.target.value);if(!next)return;if(state.active){if(next.id!==state.active.subjectId)void begin(next)}else setChosen(next.id)}}>{available.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>:null}</div>
      <div className="mochi-clock" role="timer" aria-label="Study time">{display(time)}</div>
      <p className="mochi-task" title={caption}>{caption}</p>
      <div className="mochi-controls">{state.active?<TimerActions state={state}/>:<button className="primary" aria-label={queued?'Study next: '+queued.name:subject?'Start '+subject.name:'Add subject to start'} onClick={()=>subject?void begin(subject,queued):onAddSubject?.()}>{subject?<Play/>:<Plus/>}<span title={subject?.name}>{queued?'Start studying':subject?'Start '+subject.name:'Add subject'}</span></button>}<button className="mochi-round" title="Open focus mode" aria-label="Open focus mode" onClick={()=>void run({kind:'window',action:'focus'})}><Maximize2/></button></div>
    </div>
  </section>
}

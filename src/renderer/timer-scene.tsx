import { useEffect, useState, type ReactNode } from 'react'
import { Headphones, Maximize2, PanelTop, Palette, Play, Plus } from 'lucide-react'
import type { Snapshot } from '../shared/model'
import { display } from '../shared/time'
import { begin, run, useNextBlock } from './store'
import { TimerActions, useElapsed } from './ui'
import cat from './art/cat.svg'
import studyingCat from './art/cat-studying.svg'
import pausedCat from './art/cat-paused.svg'
import breakCat from './art/cat-break.svg'
import happyCat from './art/cat-happy.svg'
import meadow from './art/meadow.svg'
import moonlit from './art/moonlit.svg'
import nook from './art/nook.svg'

const scenes={volt:{name:'Volt',art:studyingCat},meadow:{name:'Sunny meadow',art:meadow},moonlit:{name:'Moonlit campsite',art:moonlit},nook:{name:'Rainy study nook',art:nook}} as const
type Scene=keyof typeof scenes

export function TimerScene({state,children,onAddSubject,celebrating=false,dashboard=false}:{dashboard?:boolean;state:Snapshot;children?:ReactNode;onAddSubject?:()=>void;celebrating?:boolean}){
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
    : state.active?.kind==='break' ? (state.running?'Break time':'Break paused')
    : state.active?.status==='paused' ? 'Paused · '+(task?.name??subject?.name)
    : state.running ? task?.name??state.active?.category??'Studying'
    : queued?.name??(subject ? state.settings.config.mode : 'What are you studying today?')
  const scene:Scene=state.settings.scene??'volt'
  const mood=celebrating?'happy':state.active?.kind==='break'?'break':state.active&&!state.running?'paused':state.running?'studying':'idle'
  useEffect(()=>{if(!picker)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setPicker(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[picker])
  return <section className={'mochi-scene scene-'+scene+' mood-'+mood} aria-label="Study timer" data-scene={scene} data-mood={mood}>
    {scene!=='volt'&&<img className="mochi-field" src={scenes[scene].art} alt=""/>}
    {scene==='volt'&&dashboard&&<div className="companion">Study with Mochi</div>}
    <div className="mochi-scene-top"><button className="mochi-scene-switch" aria-label="Choose timer scene" aria-expanded={picker} onClick={()=>setPicker(!picker)}><Palette/><span>{scenes[scene].name}</span></button>
      {picker&&<div className="mochi-scene-picker" role="group" aria-label="Timer scenes">{(Object.keys(scenes) as Scene[]).map(key=><button key={key} className={scene===key?'selected':''} aria-pressed={scene===key} onClick={()=>{void run({kind:'settings',value:{...state.settings,scene:key==='volt'?null:key}});setPicker(false)}}><img src={scenes[key].art} alt=""/><span>{scenes[key].name}</span></button>)}</div>}</div>
    <div className="mochi-scene-content">
      <div className="mochi-subject"><Headphones aria-hidden="true"/>{available.length?<select aria-label="Study subject" value={subject?.id??''} onChange={event=>{const next=available.find(s=>s.id===event.target.value);if(!next)return;if(state.active){if(next.id!==state.active.subjectId)void begin(next)}else setChosen(next.id)}}>{available.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>:<span>Your first study session</span>}</div>
      <div className="mochi-clock" role="timer" aria-label="Study time">{display(time)}</div>
      <p className="mochi-task" title={caption}>{caption}</p>
      <div className="mochi-controls">{state.active?<TimerActions state={state}/>:<button className="primary" aria-label={queued?'Study next: '+queued.name:subject?'Start '+subject.name:'Add subject to start'} onClick={()=>subject?void begin(subject,queued):onAddSubject?.()}>{subject?<Play/>:<Plus/>}<span title={subject?.name}>{queued?'Start studying':subject?'Start '+subject.name:'Add subject'}</span></button>}<button className="mochi-round" title="Open focus mode" aria-label="Open focus mode" onClick={()=>void run({kind:'window',action:'focus'})}><Maximize2/></button></div>
      <div className="mochi-extra"><button className="quiet" onClick={()=>void run({kind:'window',action:'mini'})}><PanelTop/> Mini timer</button>{children}</div>
    </div>
    <img className="mochi-cat" src={{idle:scene==='volt'?studyingCat:cat,studying:studyingCat,paused:pausedCat,break:breakCat,happy:happyCat}[mood]} alt="Mochi the cat studies with headphones and a book"/>
    <span className="mochi-expression" aria-hidden="true">{mood==='happy'?'✦  Yay!':mood==='paused'?'…':mood==='break'?'☕':mood==='studying'?'✦':''}</span>
  </section>
}

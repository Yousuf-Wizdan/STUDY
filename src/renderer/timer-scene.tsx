import { Headphones, Maximize2, PanelTop } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Snapshot } from '../shared/model'
import { display } from '../shared/time'
import { run } from './store'
import { SubjectPicker, TimerActions, useElapsed } from './ui'
import cat from './art/cat.svg'
import meadow from './art/meadow.svg'

export function TimerScene({state,children}:{state:Snapshot;children?:ReactNode}){
  const elapsed=useElapsed()
  const subject=state.data.subjects.find(s=>s.id===state.active?.subjectId)
  const task=state.data.tasks.find(t=>t.id===state.active?.taskId)
  const time=state.target?Math.max(0,state.target-elapsed):elapsed
  return <section className="mochi-scene" aria-label="Study timer">
    <img className="mochi-field" src={meadow} alt=""/>
    <div className="mochi-scene-content">
      <div className="mochi-subject"><Headphones aria-hidden="true"/>{state.data.subjects.some(s=>!s.archived)?<SubjectPicker state={state}/>:<span>Choose a subject to start</span>}</div>
      <div className="mochi-clock" role="timer" aria-label="Study time">{display(time)}</div>
      <p className="mochi-task">{task?.name??(state.active?.kind==='break'?'Take a breath':state.active?.status==='paused'?'Paused and ready when you are':subject?'Your study time starts here':'Make today a good study day')}</p>
      <div className="mochi-controls"><TimerActions state={state}/><button className="mochi-round" title="Open focus mode" aria-label="Open focus mode" onClick={()=>void run({kind:'window',action:'focus'})}><Maximize2/></button></div>
      <div className="mochi-extra"><button className="quiet" onClick={()=>void run({kind:'window',action:'mini'})}><PanelTop/> Mini timer</button>{children}</div>
    </div>
    <img className="mochi-cat" src={cat} alt="A cat wearing headphones studies with a book"/>
  </section>
}

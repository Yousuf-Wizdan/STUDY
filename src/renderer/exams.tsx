import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import type { Exam, Snapshot, Topic } from '../shared/model'
import { datePlus, daysBetween, duration, studyDay } from '../shared/time'
import { Empty, Goal, Heading, Modal, Panel, Submit, num, str, val } from './ui'
import { addGate, gateSubjects, StartTopic } from './study'
import { run, useUI } from './store'

const gateChapters=[
 ['Discrete mathematics','Linear algebra','Calculus','Probability and statistics'],
 ['Verbal aptitude','Quantitative aptitude','Analytical aptitude','Spatial aptitude'],
 ['C programming','Recursion','Arrays and linked structures','Trees and graphs'],
 ['Asymptotic analysis','Searching and sorting','Greedy and dynamic programming','Graph algorithms'],
 ['Processes and threads','Synchronization and deadlocks','Scheduling','Memory and file systems'],
 ['Relational model and SQL','Normalization','Indexing','Transactions and concurrency'],
 ['Layering and switching','Data link layer','IP addressing and routing','Transport and application protocols'],
 ['Regular languages','Context-free languages','Turing machines','Undecidability'],
 ['Lexical analysis','Parsing','Syntax-directed translation','Optimization and data flow'],
 ['Boolean algebra','Combinational circuits','Sequential circuits','Number representation'],
 ['Instructions and addressing','Datapath and control','Pipelining','Memory and I/O']
]
export function Syllabus({state}:{state:Snapshot}){
  const today=studyDay(Date.now(),state.settings)
  const [selected,setSelected]=useState('')
  const [examEdit,setExam]=useState<Exam|null|undefined>()
  const [topicEdit,setTopic]=useState<Topic|null|undefined>()
  const [mockEdit,setMock]=useState(false)
  const [template,setTemplate]=useState(false)
  const openRequested=useUI(s=>s.newExam)
  useEffect(()=>{if(openRequested){setExam(null);useUI.getState().openExam(false)}},[openRequested])
  const [filter,setFilter]=useState('All')
  const exam=state.data.exams.find(e=>e.id===selected)??state.data.exams[0]
  const topics=state.data.topics.filter(t=>t.examId===exam?.id)
  const done=topics.filter(t=>t.done).length
  const remaining=topics.filter(t=>!t.done).reduce((sum,t)=>sum+t.estimate,0)
  const left=exam?daysBetween(today,exam.date):0
  const mocks=state.data.mocks.filter(m=>m.examId===exam?.id).sort((a,b)=>b.date.localeCompare(a.date))
  const due=(t:Topic)=>t.done&&(!t.revisions.length||daysBetween(t.revisions.at(-1)??today,today)>=7)
  const groups=[...new Set(topics.map(t=>t.subjectId))]
  return <><Heading title="Syllabus tracker" detail="Exam preparation" actions={<><button onClick={()=>setTemplate(true)}>GATE CSE template</button><button className="primary" onClick={()=>setExam(null)}><Plus/> Add exam</button></>}/>
  {exam?<><div className="toolbar"><select aria-label="Exam" value={exam.id} onChange={e=>setSelected(e.target.value)}>{state.data.exams.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><button onClick={()=>setExam(exam)}>Edit exam</button><button onClick={()=>setTopic(null)}><Plus/> Add topic</button><select aria-label="Filter topics" value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Unfinished</option><option>Revision due</option></select></div>
  <div className="metric-grid exam-metrics"><div className="panel metric"><small>Exam date · {exam.date}</small><strong>{left>0?'D−'+left:left===0?'Today':'Exam completed'}</strong></div><div className="panel metric"><small>Syllabus covered</small><strong>{done} / {topics.length}</strong></div><div className="panel metric"><small>Remaining workload</small><strong>{duration(remaining*60000)}</strong></div><div className="panel metric"><small>Required per day</small><strong>{left>=0?duration(remaining*60000/Math.max(left,1)):'—'}</strong></div></div>
  {!topics.length&&<Panel title="Topics"><Empty>Add a topic or start a new exam with the GATE CSE template.</Empty></Panel>}
  {groups.map(id=>{
    const subject=state.data.subjects.find(s=>s.id===id)
    const items=topics.filter(t=>t.subjectId===id)
    const shown=items.filter(t=>filter==='All'||(filter==='Unfinished'?!t.done:due(t)))
    return shown.length>0&&<Panel key={id??'none'} title={subject?.name??'Unassigned'} action={<small>{items.filter(t=>t.done).length} / {items.length}</small>}>
      <Goal value={items.filter(t=>t.done).length} max={items.length} label="Topic completion"/>
      {shown.map(t=><div className="list-row topic-row" key={t.id}><input aria-label={'Complete '+t.name} type="checkbox" checked={t.done} onChange={()=>void run({kind:'put',entry:{table:'topics',value:{...t,done:!t.done}}})}/><button className="quiet task-name" onClick={()=>setTopic(t)}>{t.name}<small>{t.chapter} · {t.revisions.length} revisions{t.pyq?' · PYQ complete':''}</small></button><button onClick={()=>void run({kind:'put',entry:{table:'topics',value:{...t,revisions:[...t.revisions,today]}}})}>Log revision</button><StartTopic state={state} topicId={t.id} subjectId={t.subjectId}/></div>)}
    </Panel>
  })}
  <Panel title="Mock tests" action={<button onClick={()=>setMock(true)}><Plus/> Record score</button>}>{mocks.length?mocks.map(m=><div className="list-row" key={m.id}><span><strong>{m.name}</strong><small>{m.date}{m.notes?' · '+m.notes:''}</small></span><span className="right-number">{m.score} / 100</span><button className="quiet danger" onClick={()=>{if(confirm('Delete this mock result?'))void run({kind:'remove',table:'mocks',id:m.id})}}>Delete</button></div>):<Empty>Record mock scores and the topics you want to revisit.</Empty>}</Panel>
  </>:<Panel title="Exams"><Empty>Add an exam to see the countdown and track topics, revision and mock scores.</Empty></Panel>}
  {examEdit!==undefined&&<Modal title={examEdit?'Edit exam':'Add exam'} onClose={()=>setExam(undefined)}><form onSubmit={async e=>{const f=val(e);const id=examEdit?.id??crypto.randomUUID();if(await run({kind:'put',entry:{table:'exams',value:{id,name:str(f,'name'),date:str(f,'date'),score:num(f,'score'),notes:str(f,'notes')}}})){setSelected(id);setExam(undefined)}}}>
    <label>Exam name<input name="name" required defaultValue={examEdit?.name}/></label><div className="form-grid"><label>Exam date<input name="date" type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" required defaultValue={examEdit?.date??datePlus(today,90)}/></label><label>Target score<input name="score" type="number" min="0" max="100" step=".01" defaultValue={examEdit?.score??70}/></label></div><label>Notes<textarea name="notes" defaultValue={examEdit?.notes}/></label><footer className="actions">{examEdit&&<button type="button" className="danger" onClick={async()=>{if(confirm('Delete this exam, its topics, and its mock scores?')&&await run({kind:'remove',table:'exams',id:examEdit.id}))setExam(undefined)}}>Delete</button>}<Submit/></footer>
  </form></Modal>}
  {topicEdit!==undefined&&exam&&<Modal title={topicEdit?'Edit topic':'Add topic'} onClose={()=>setTopic(undefined)}><form onSubmit={async e=>{const f=val(e);if(await run({kind:'put',entry:{table:'topics',value:{id:topicEdit?.id??crypto.randomUUID(),examId:exam.id,name:str(f,'name'),chapter:str(f,'chapter'),subjectId:str(f,'subject')||null,estimate:num(f,'estimate'),done:f.has('done'),pyq:f.has('pyq'),revisions:topicEdit?.revisions??[]}}}))setTopic(undefined)}}>
    <label>Topic<input name="name" required defaultValue={topicEdit?.name}/></label><label>Chapter<input name="chapter" required defaultValue={topicEdit?.chapter}/></label><div className="form-grid"><label>Subject<select name="subject" defaultValue={topicEdit?.subjectId??''}><option value="">Unassigned</option>{state.data.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Estimated minutes<input name="estimate" type="number" min="0" max="1440" defaultValue={topicEdit?.estimate??60}/></label></div>
    <label className="check-label"><input name="done" type="checkbox" defaultChecked={topicEdit?.done}/> Syllabus complete</label><label className="check-label"><input name="pyq" type="checkbox" defaultChecked={topicEdit?.pyq}/> PYQ practice complete</label><footer className="actions">{topicEdit&&<button type="button" className="danger" onClick={async()=>{if(confirm('Delete this topic?')&&await run({kind:'remove',table:'topics',id:topicEdit.id}))setTopic(undefined)}}>Delete</button>}<Submit/></footer>
  </form></Modal>}
  {mockEdit&&exam&&<Modal title="Record mock score" onClose={()=>setMock(false)}><form onSubmit={async e=>{const f=val(e);if(await run({kind:'put',entry:{table:'mocks',value:{id:crypto.randomUUID(),examId:exam.id,name:str(f,'name'),date:str(f,'date'),score:num(f,'score'),notes:str(f,'notes')}}}))setMock(false)}}>
    <label>Mock name<input name="name" required/></label><div className="form-grid"><label>Date<input type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" name="date" defaultValue={today} required/></label><label>Score out of 100<input type="number" name="score" min="0" max="100" step=".01" required/></label></div><label>Weak topics and notes<textarea name="notes"/></label><footer className="actions"><Submit/></footer></form></Modal>}
  {template&&<Modal title="GATE CSE template" onClose={()=>setTemplate(false)}><form onSubmit={async e=>{
    const f=val(e)
    await addGate(state)
    const id=crypto.randomUUID()
    if(!await run({kind:'put',entry:{table:'exams',value:{id,name:str(f,'name'),date:str(f,'date'),score:70,notes:'Syllabus outline based on GATE 2026.'}}}))return
    const subjects=useUI.getState().state?.data.subjects??[]
    for(const [index,subject] of gateSubjects.entries())for(const name of gateChapters[index]){
      if(!await run({kind:'put',entry:{table:'topics',value:{id:crypto.randomUUID(),examId:id,name,chapter:name,subjectId:subjects.find(s=>s.name===subject)?.id??null,estimate:0,done:false,pyq:false,revisions:[]}}}))return
    }
    setSelected(id);setTemplate(false)
  }}><label>Attempt name<input name="name" required defaultValue="GATE CSE"/></label><label>Exam date<input type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" name="date" required/></label><p className="muted">Creates an editable attempt with 11 subjects and a syllabus outline.</p><footer className="actions"><Submit>Create attempt</Submit></footer></form></Modal>}
  </>
}


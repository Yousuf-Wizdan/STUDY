import { useState } from 'react'
import type { Snapshot } from '../shared/model'
import { run, useUI } from './store'
import { Modal, str, val } from './ui'

const gateSubjects=['Engineering Mathematics','General Aptitude','Programming and Data Structures','Algorithms','Operating Systems','Database Management Systems','Computer Networks','Theory of Computation','Compiler Design','Digital Logic','Computer Organization and Architecture']
const codes=['MATH','GA','DS','ALGO','OS','DBMS','CN','TOC','CD','DL','COA']
const colors=['#c7ed52','#ff9a68','#f1be79','#94c984','#e9d797','#ef9aa2','#dfbd4e']
async function addGate(state:Snapshot){
  for(const [index,name] of gateSubjects.entries()){
    if(state.data.subjects.some(s=>s.name===name))continue
    if(!await run({kind:'put',entry:{table:'subjects',value:{id:crypto.randomUUID(),name,code:codes[index],color:colors[index%colors.length],target:60,archived:false,order:state.data.subjects.length+index}}}))return false
  }
  return true
}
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
export function GateTemplate({state,close}:{state:Snapshot;close:(id?:string)=>void}){
  const [saving,setSaving]=useState(false)
  const error=useUI(s=>s.error)
  return <Modal title="GATE CSE template" onClose={()=>{if(!saving)close()}}><form onSubmit={async e=>{
    const f=val(e)
    if(saving)return
    setSaving(true)
    try{
      if(!await addGate(state))return
      const id=crypto.randomUUID()
      if(!await run({kind:'put',entry:{table:'exams',value:{id,name:str(f,'name'),date:str(f,'date'),score:70,notes:'Syllabus outline based on GATE 2026.'}}}))return
      const subjects=useUI.getState().state?.data.subjects??[]
      for(const [index,subject] of gateSubjects.entries())for(const name of gateChapters[index]){
        if(!await run({kind:'put',entry:{table:'topics',value:{id:crypto.randomUUID(),examId:id,name,chapter:name,subjectId:subjects.find(s=>s.name===subject)?.id??null,estimate:0,done:false,pyq:false,revisions:[]}}}))return
      }
      close(id)
    }finally{setSaving(false)}
  }}><label>Attempt name<input name="name" required defaultValue="GATE CSE"/></label><label>Exam date<input type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" name="date" required/></label><p className="muted">Creates an editable attempt with 11 subjects and a syllabus outline.</p>{error&&<p role="alert">{error}</p>}<footer className="actions"><button type="submit" className="primary" disabled={saving}>{saving?'Creating…':'Create attempt'}</button></footer></form></Modal>
}

import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { day } from '../shared/model'
import type { Session, Snapshot } from '../shared/model'
import { datePlus, daysBetween, duration, localTime, studyDay } from '../shared/time'
import { Empty, Goal, Heading, Pair, Panel, SessionEditor, SessionRows } from './ui'
import { summarize } from '../shared/report'
import { run } from './store'
const hr=3600000
const ranges=[['Day',1],['Week',7],['Month',30],['Year',365]] as const
export function Analytics({state}:{state:Snapshot}){
  const today=studyDay(Date.now(),state.settings)
  const [start,setStart]=useState(datePlus(today,-6))
  const [end,setEnd]=useState(today)
  const [subject,setSubject]=useState('')
  const [category,setCategory]=useState('')
  const [edit,setEdit]=useState<Session|null>(null)
  const span=Math.max(0,Math.min(3660,daysBetween(start,end)+1))
  const report=useMemo(()=>summarize(state.data.sessions,state.data.tasks,state.settings,start,end,subject,category),[state.data.sessions,state.data.tasks,state.settings,start,end,subject,category])
  const slices=report.timeline
  const filtered=slices.filter(s=>s.date>=start&&s.date<=end)
  const study=filtered.filter(s=>s.session.kind==='study')
  const sum=study.reduce((n,s)=>n+s.ms,0)
  const breaks=filtered.filter(s=>s.session.kind==='break').reduce((n,s)=>n+s.ms,0)
  const interruptions=state.data.interruptions.filter(s=>{const d=studyDay(s.at,state.settings);return d>=start&&d<=end})
  const observed=new Map([...report.buckets].map(([date,bucket])=>[date,bucket.study]))
  const days=report.days.map(d=>({...d,study:d.study/hr,plan:d.plan/hr,cumulative:d.cumulative/hr}))
  const heat=Array.from({length:364},(_,i)=>datePlus(today,i-363))
  const planned=days.reduce((n,d)=>n+d.plan*hr,0)
  const subjects=Array.from(new Set(study.map(s=>s.session.subjectId))).map(id=>({
    id,name:state.data.subjects.find(s=>s.id===id)?.name??'Deleted subject',time:study.filter(s=>s.session.subjectId===id).reduce((n,s)=>n+s.ms,0)
  })).sort((a,b)=>b.time-a.time)
  const source=[...new Map(filtered.map(s=>[s.session.id,s.session])).values()].reverse()
  const hours=Array.from({length:24},()=>0)
  for(const s of study){
    let cursor=s.start
    while(cursor<s.start+s.ms){
      const at=localTime(cursor,state.settings.zone)
      const hour=Number(at.slice(0,2))
      const remain=hr-(Number(at.slice(3))*60000+cursor%60000)
      const consumed=Math.min(remain,s.start+s.ms-cursor)
      hours[hour]+=consumed
      cursor+=consumed
    }
  }
  const longest=Math.max(0,...study.map(s=>s.ms))
  const weekly=days.slice(-7).reduce((n,d)=>n+d.study*hr,0)
  const buckets=[{name:'Under 15m',min:0,max:15},{name:'15–30m',min:15,max:30},{name:'30–60m',min:30,max:60},{name:'60m or more',min:60,max:Infinity}].map(b=>({...b,count:study.filter(s=>s.ms/60000>=b.min&&s.ms/60000<b.max).length}))
  return <><Heading title="Analytics" detail="Study history" actions={<><button onClick={()=>void run({kind:'file',action:'csv'})}>Export sessions</button><button onClick={()=>void run({kind:'export-report',start,end,subject,category})}>Export report</button></>}/>
  <div className="toolbar analytics-filters"><div className="segmented">{ranges.map(([name,count])=><button key={name} aria-pressed={span===count} className={span===count?'active':''} onClick={()=>{setStart(datePlus(today,1-count));setEnd(today)}}>{name}</button>)}</div>
  <input aria-label="From date" type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" key={'from'+start} defaultValue={start} onChange={e=>{const d=day.safeParse(e.target.value);if(d.success)setStart(d.data)}}/><input aria-label="To date" type="text" inputMode="numeric" placeholder="YYYY-MM-DD" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" key={'to'+end} defaultValue={end} onChange={e=>{const d=day.safeParse(e.target.value);if(d.success)setEnd(d.data)}}/>
  <select aria-label="Filter subject" value={subject} onChange={e=>setSubject(e.target.value)}><option value="">All subjects</option>{state.data.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
  <select aria-label="Filter category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{[...new Set(state.data.sessions.map(s=>s.category))].map(c=><option key={c}>{c}</option>)}</select></div>
  {(!span||daysBetween(start,end)>=3660)&&<p className="notice">Choose a range of up to 3,660 days in chronological order.</p>}
  {span>0&&!study.length&&<p className="report-empty">No study time matches these filters. Change the dates or log a session in Study Timer.</p>}
  <div className="metric-grid">{[['Total study',duration(sum)],['Daily average',duration(sum/Math.max(span,1))],['Longest focus',duration(longest)],['Study / break',duration(sum)+' / '+duration(breaks)],['Consistency',days.filter(d=>d.study>0).length+' of '+span+' days'],['Distractions',String(interruptions.length)]].map(([label,value])=><div className="panel metric" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
  <div className="analytics-grid"><Panel title="Planned and actual" classes="span-all" action={<span className="muted">{duration(planned)} planned · {duration(sum)} studied</span>}>
    <div className="chart"><ResponsiveContainer width="100%" height={240}><BarChart data={days.length>90?days.filter((_,i)=>i%Math.ceil(days.length/90)===0).map((d,i)=>{const group=days.slice(i*Math.ceil(days.length/90),(i+1)*Math.ceil(days.length/90));return {...d,study:group.reduce((n,x)=>n+x.study,0),plan:group.reduce((n,x)=>n+x.plan,0)}}):days}><CartesianGrid stroke="var(--divider)" vertical={false}/><XAxis dataKey="date" tickFormatter={d=>d.slice(5)} stroke="var(--muted)" tickLine={false}/><YAxis tickFormatter={value=>duration(Number(value)*hr)} stroke="var(--muted)" tickLine={false}/><Tooltip formatter={value=>duration(Number(value)*hr)} contentStyle={{background:'var(--surface)',borderColor:'var(--divider)',borderRadius:0,color:'var(--ink)'}}/><Legend/><Bar isAnimationActive={false} name="Planned" dataKey="plan" fill="var(--divider)" stroke="var(--muted)"/><Bar isAnimationActive={false} minPointSize={v=>Number(v)>0?2:0} name="Actual" dataKey="study" fill="var(--accent)"/></BarChart></ResponsiveContainer></div>
    <details><summary>Daily totals and cumulative study</summary><div className="table-scroll"><table><thead><tr><th>Date</th><th>Planned</th><th>Study</th><th>Cumulative</th><th>Goal</th></tr></thead><tbody>{days.map(d=><tr key={d.date}><td>{d.date}</td><td>{duration(d.plan*hr)}</td><td>{duration(d.study*hr)}</td><td>{duration(d.cumulative*hr)}</td><td>{state.settings.daily?Math.round(d.study*60/state.settings.daily*100)+'%':'No goal'}</td></tr>)}</tbody></table></div></details>
  </Panel><Panel title="Cumulative study" classes="span-all"><div className="chart"><ResponsiveContainer width="100%" height={235}><LineChart data={days}><CartesianGrid stroke="var(--divider)" vertical={false}/><XAxis dataKey="date" tickFormatter={d=>d.slice(5)} stroke="var(--muted)"/><YAxis tickFormatter={v=>duration(Number(v)*hr)} stroke="var(--muted)"/><Tooltip formatter={v=>duration(Number(v)*hr)} contentStyle={{background:'var(--surface)',borderColor:'var(--divider)',borderRadius:0,color:'var(--ink)'}}/><Line name="Cumulative" dataKey="cumulative" stroke="var(--accent)" strokeWidth={2} dot={false} isAnimationActive={false}/></LineChart></ResponsiveContainer></div></Panel><Panel title="Subject allocation">{subjects.length?subjects.map(s=><div className="allocation" key={s.id}><div><span>{s.name}</span><strong>{duration(s.time)} · {Math.round(s.time/sum*100)}%</strong></div><Pair planned={0} actual={s.time} max={sum}/></div>):<Empty>Finish a session to see how you split your time across subjects.</Empty>}</Panel>
  <Panel title="Goals and interval lengths"><Goal value={weekly} max={state.settings.weekly*60000} label="Last seven days of this range"/>{buckets.map(b=><div className="list-row" key={b.name}><span>{b.name}</span><span className="right-number">{b.count}</span></div>)}</Panel>
  <Panel title="Study activity" classes="span-all"><div className="heat-scroll"><div className="heatmap">{heat.map(d=><span key={d} title={d+' · '+duration(observed.get(d)??0)} aria-label={d+' '+duration(observed.get(d)??0)} style={{background:(observed.get(d)??0)>0?'color-mix(in srgb, var(--accent) '+Math.min(100,20+(observed.get(d)??0)/hr*15)+'%, var(--hover))':'var(--hover)'}}/>)}</div></div></Panel>
  <Panel title="Study by hour" classes="span-all"><div className="hour-heat">{hours.map((ms,i)=><div key={i} title={String(i).padStart(2,'0')+':00 · '+duration(ms)}><i style={{opacity:ms?.2+.8*ms/Math.max(...hours):0}}/><small>{String(i).padStart(2,'0')}</small></div>)}</div></Panel>
  <Panel title="Session timeline" classes="span-all"><SessionRows state={state} sessions={source} onEdit={setEdit}/></Panel>
  {interruptions.length>0&&<Panel title="Distraction history" classes="span-all">{interruptions.slice(-100).reverse().map(x=><div className="list-row" key={x.id}>{x.app}<small className="right-number">{studyDay(x.at,state.settings)} · {localTime(x.at,state.settings.zone)}</small></div>)}</Panel>}
  </div>{edit&&<SessionEditor state={state} date={today} value={edit} close={()=>setEdit(null)}/>}</>
}

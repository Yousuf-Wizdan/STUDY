import { useEffect, useState } from 'react'
import type { CloudCommand, CloudState } from '../shared/cloud'
import type { Snapshot } from '../shared/model'
import { datePlus, duration, studyDay } from '../shared/time'
import { Empty, Heading, Modal, Panel, Submit, num, str, val } from './ui'
import { useUI } from './store'

export function useCloud(){
  const [state,setState]=useState<CloudState|null>(null)
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    const stop=window.studyline.watchCloud(setState)
    void window.studyline.cloud({kind:'read'}).then(setState,()=>{})
    return stop
  },[])
  async function send(command:CloudCommand){
    setBusy(true)
    useUI.getState().setError('')
    try{setState(await window.studyline.cloud(command));return true}
    catch(error){useUI.getState().setError((error instanceof Error?error.message:String(error)).replace(/^Error invoking remote method '[^']+': (Error: )?/,''));return false}
    finally{setBusy(false)}
  }
  return {state,send,busy}
}
export type CloudUI=ReturnType<typeof useCloud>
export function StudyGroups({cloud,snapshot,ranking=false}:{cloud:CloudUI;snapshot:Snapshot;ranking?:boolean}){
  const {state,send,busy}=cloud
  const [create,setCreate]=useState(false)
  const [period,setPeriod]=useState('Week')
  const [metric,setMetric]=useState('Duration')
  const [message,setMessage]=useState('')
  const [now,setNow]=useState(Date.now())
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[])
  const user=state?.user
  const group=state?.selected
  const member=state?.members.find(m=>m.user_id===user?.id)
  const today=studyDay(now,snapshot.settings)
  const from=period==='Day'?today:period==='Month'?today.slice(0,7)+'-01':datePlus(today,-6)
  const ranks=(state?.members??[]).filter(m=>m.share_totals).map(m=>{
    const rows=state?.logs.filter(row=>row.user_id===m.user_id&&row.day>=from&&row.day<=today)??[]
    return {m,seconds:metric==='Duration'?rows.reduce((n,row)=>n+row.seconds,0):Math.max(0,...rows.map(row=>row.longest))}
  }).filter(row=>row.seconds>0).sort((a,b)=>b.seconds-a.seconds||a.m.display_name.localeCompare(b.m.display_name))
  return <><Heading title={ranking?'Leaderboard':'Study groups'} detail="Studyline online" actions={user?<><button disabled={busy} onClick={()=>void send({kind:'read'})}>Refresh</button><button disabled={busy} onClick={()=>void send({kind:'signout'})}>Sign out</button></>:null}/>
  {state?.notice&&<p className="notice" role="status">{state.notice}</p>}
  {!user?<Panel title="Sign in"><form onSubmit={event=>{const submitter=event.nativeEvent instanceof SubmitEvent?event.nativeEvent.submitter:null;const f=val(event);void send({kind:submitter instanceof HTMLButtonElement&&submitter.value==='signup'?'signup':'signin',email:str(f,'email'),password:str(f,'password')})}}>
  <div className="form-grid"><label>Email<input name="email" type="email" required autoComplete="username"/></label><label>Password<input name="password" type="password" required minLength={8} autoComplete="current-password"/></label></div><footer className="actions"><button disabled={busy} type="submit" value="signup">Create account</button><button disabled={busy} type="submit" className="primary">Sign in</button></footer></form></Panel>:
  <>
  <div className="toolbar"><select aria-label="Study group" value={group?.id??''} onChange={e=>{if(e.target.value)void send({kind:'select',id:e.target.value})}}><option value="" disabled>Choose a group</option>{state.groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select><button disabled={busy} onClick={()=>setCreate(true)}>Create group</button>{group&&!member&&<button disabled={busy} className="primary" onClick={()=>void send({kind:'join',key:group.id})}>Join group</button>}</div>
  {!ranking&&<form className="toolbar" onSubmit={e=>{const f=val(e);void send({kind:'join',key:str(f,'invite')})}}><label>Private invite code<input name="invite" required/></label><button disabled={busy} type="submit">Join with code</button></form>}
  {!member&&<Panel title={group?.name??'Find a study group'}><Empty>Join a group to see its members, rankings, and messages. Sharing starts off.</Empty></Panel>}
  {member&&group&&(ranking?<Panel title={group.name} action={<div className="actions"><select aria-label="Rank period" value={period} onChange={e=>setPeriod(e.target.value)}><option>Day</option><option>Week</option><option>Month</option></select><select aria-label="Rank metric" value={metric} onChange={e=>setMetric(e.target.value)}><option>Duration</option><option>Longest</option></select></div>}>
    {ranks.length?ranks.map((r,i)=><div className="list-row" key={r.m.user_id}><small>{i+1}</small><strong>{r.m.display_name}</strong><span className="right-number">{duration(r.seconds*1000)}</span></div>):<Empty>No participating members have shared timer records for this period.</Empty>}
  </Panel>:<div className="analytics-grid"><Panel title={group.name} action={<small>{group.goal_minutes?'Daily group goal · '+duration(group.goal_minutes*60000):'No group goal'}</small>}>
    {state.members.map(m=>{
      const live=state.presence.find(p=>p.user_id===m.user_id&&p.active&&now-Date.parse(p.updated_at)<90000)
      return <div className="list-row" key={m.user_id}><i className={'dot '+(live?'running':'')}/><span>{m.display_name}<small>{live?.subject??(live?'Studying':'Away')}</small></span>{live&&<span className="right-number">{duration((live.elapsed+Math.max(0,(now-Date.parse(live.updated_at))/1000))*1000)}</span>}</div>
    })}
    <div className="actions">{group.owner===user.id&&<button disabled={busy} onClick={()=>void send({kind:'invite'})}>Show invite code</button>}<button disabled={busy} onClick={()=>{if(confirm('Leave this study group?'))void send({kind:'leave'})}}>Leave group</button></div>{state.invite&&<label>Invite code<input readOnly value={state.invite}/></label>}
  </Panel><Panel title="Sharing"><form key={group.id+String(member.share_totals)+String(member.share_live)+String(member.share_subject)} onSubmit={e=>{const f=val(e);void send({kind:'share',name:str(f,'name'),totals:f.has('totals'),live:f.has('live'),subject:f.has('subject')})}}>
    <label>Display name<input name="name" defaultValue={member.display_name} maxLength={80} required/></label><label className="check-label"><input type="checkbox" name="totals" defaultChecked={member.share_totals}/> Share tracked study totals</label><label className="check-label"><input type="checkbox" name="live" defaultChecked={member.share_live}/> Share live study status</label><label className="check-label"><input type="checkbox" name="subject" defaultChecked={member.share_subject}/> Include current subject in live status</label><footer className="actions"><Submit/></footer></form>
  </Panel><Panel title="Group messages" classes="span-all"><div className="message-list">{[...state.messages].reverse().map(m=><div className="list-row" key={m.id}><span><strong>{state.members.find(x=>x.user_id===m.user_id)?.display_name??'Former member'}</strong><small>{new Date(m.created_at).toLocaleString()}</small><p>{m.text}</p></span></div>)}</div><form onSubmit={async event=>{event.preventDefault();if(await send({kind:'message',text:message}))setMessage('')}}><label>Message<input value={message} onChange={e=>setMessage(e.target.value)} required maxLength={1000}/></label><footer className="actions"><button className="primary" disabled={busy}>Send</button></footer></form></Panel></div>)}
  {!ranking&&<Panel title="Personal cloud backup"><div className="actions"><button disabled={busy} onClick={()=>void send({kind:'upload'})}>Upload local records</button><button disabled={busy} onClick={()=>void send({kind:'download'})}>Restore cloud backup</button><button disabled={busy} className="danger" onClick={()=>void send({kind:'erase'})}>Delete cloud backup</button></div>{state.updated>0&&<small>Last updated {new Date(state.updated).toLocaleTimeString()}</small>}</Panel>}
  </>}
  {create&&<Modal title="Create a study group" onClose={()=>setCreate(false)}><form onSubmit={async e=>{const f=val(e);if(await send({kind:'create',name:str(f,'name'),public:f.has('public'),goal:num(f,'goal')}))setCreate(false)}}><label>Name<input name="name" required maxLength={80}/></label><label>Daily group goal in minutes<input name="goal" type="number" min="0" max="1440" defaultValue={0}/></label><label className="check-label"><input name="public" type="checkbox"/> List this group publicly</label><footer className="actions"><Submit>Create group</Submit></footer></form></Modal>}
  </>
}


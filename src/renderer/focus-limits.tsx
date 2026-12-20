import { useState } from 'react'
import { focusLists, type Snapshot } from '../shared/model'
import { run } from './store'
import { Modal, Submit, str, val } from './ui'

function lines(text:string){return text.split('\n').map(line=>line.trim()).filter(Boolean)}

export function FocusLimits({state}:{state:Snapshot}){
  const [editing,setEditing]=useState(false)
  const [error,setError]=useState('')
  const active=state.active
  if(active?.kind!=='study'||!state.running)return null
  if(state.guard==='starting'||state.guard==='active')return <div className="limit-bar">
    <button className="primary" onClick={()=>void run({kind:'exit-focus'})}>Exit app limits</button>
    <strong role="status">{state.guard==='starting'?'Starting…':'App limits on'}</strong>
    {state.guard==='active'&&state.focusLists.sites.length>0&&<select aria-label="Open allowed site" value="" onChange={e=>void run({kind:'open-site',index:Number(e.target.value)})}>
      <option disabled value="">Open allowed site</option>
      {state.focusLists.sites.map((site,index)=><option key={index} value={index}>{site}</option>)}
    </select>}
  </div>
  return <>
    {state.guard==='failed'&&<span role="alert">Windows monitoring unavailable. Limits are off. </span>}
    <button onClick={()=>{setError('');setEditing(true)}}>Set app limits</button>
    {editing&&<Modal title="App limits for this interval" onClose={()=>setEditing(false)}>
      <form onSubmit={async event=>{
        const form=val(event)
        const parsed=focusLists.safeParse({apps:lines(str(form,'apps')),sites:lines(str(form,'sites'))})
        if(!parsed.success){setError(parsed.error.issues[0].message);return}
        const app=form.get('browserApp')
        const browserApp=app==='chrome'||app==='msedge'?app:undefined
        if(await run({kind:'enable-focus',sessionId:active.id,lists:parsed.data,browserApp}))setEditing(false)
        else setError('Could not start limits. Check that study time is running.')
      }}>
        <p>Studyline tries to minimize other foreground apps. Windows system tools stay available. Leave both lists empty for Studyline and system tools only.</p>
        <label>Allowed apps · one executable per line<textarea name="apps" defaultValue={state.focusLists.apps.join('\n')} placeholder="Notepad.exe"/></label>
        {state.browser.apps.length>0&&<>
          <label>Allow a connected browser for this interval<select name="browserApp">
            <option value="">Use the app list only</option>
            {state.browser.apps.map(app=><option key={app} value={app}>{app==='chrome'?'Chrome':'Microsoft Edge'}</option>)}
          </select></label>
          <p className="muted">Windows allows all its tabs and profiles while connected. Only paired profiles receive session updates. The app list still applies after disconnection.</p>
        </>}
        <label>Allowed sites · one HTTPS address per line<textarea name="sites" defaultValue={state.focusLists.sites.join('\n')} placeholder="https://en.wikipedia.org"/></label>
        <p>Each address allows its entire origin in a separate Studyline window. Add subdomains separately. Allowing a browser app gives access to every tab.</p>
        <p className="muted">Lists stay on this device. Limits replace monitoring until you pause, finish, switch subjects or choose Exit app limits here or in the tray.</p>
        {error&&<p role="alert">{error}</p>}
        <footer className="actions"><Submit>Enable app limits</Submit></footer>
      </form>
    </Modal>}
  </>
}

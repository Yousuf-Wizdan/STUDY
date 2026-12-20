import { useState, type ComponentType } from 'react'
import type { BrowserStatus } from '../shared/model'
import { Panel } from './ui'
import { run, useUI } from './store'

type Preferences=BrowserStatus['settings']
type SettingsPanel=ComponentType<{settings:Preferences;change:(patch:Partial<Preferences>)=>void}>
const featurePanels:Record<string,SettingsPanel>={}

const labels={off:'Off',connected:'Connected',disconnected:'Waiting for a browser',unavailable:'Local port unavailable'}
export function BrowserProtection({browser:{settings,status}}:{browser:BrowserStatus}){
  const [key,setKey]=useState('')
  const change=(patch:Partial<typeof settings>)=>void run({kind:'browser-settings',value:{...settings,...patch}})
  const reveal=async()=>{
    if(key){setKey('');return}
    try{setKey(await window.studyline.pairingKey())}
    catch{useUI.getState().setError('Could not read the pairing key. Turn browser protection off and on again.')}
  }
  return <Panel title="Browser protection" action={<strong role="status">{labels[status]}</strong>}>
    <div className="settings-grid">
      <label className="check-label"><input type="checkbox" checked={settings.enabled} onChange={()=>{setKey('');change({enabled:!settings.enabled})}}/>Enable browser protection</label>
      <label>Protection level<select value={settings.protection} onChange={e=>{
        const value=e.target.value
        if(value==='gentle'||value==='strict'||value==='deep')change({protection:value})
      }}><option value="gentle">Gentle</option><option value="strict">Strict</option><option value="deep">Deep</option></select></label>
      <label className="check-label"><input type="checkbox" checked={settings.youtubeStudyMode} onChange={()=>change({youtubeStudyMode:!settings.youtubeStudyMode})}/>YouTube Study Mode</label>
    </div>
    <p>This build syncs your timer, subject and task. It saves your preferences for future modules. No sites or videos are blocked.</p>
    {Object.entries(featurePanels).map(([id,Feature])=><Feature key={id} settings={settings} change={change}/>)}
    <details open={status==='disconnected'||status==='unavailable'}>
      <summary>Connect Chrome or Edge</summary>
      <ol>
        <li>Open chrome://extensions or edge://extensions and enable Developer mode.</li>
        <li>Choose Load unpacked and select the built dist/extension folder.</li>
        <li>Enable browser protection here. Paste the private key into the Studyline popup in each profile.</li>
      </ol>
      {settings.enabled&&<div className="actions"><button onClick={()=>void reveal()}>{key?'Hide key':'Show pairing key'}</button>
        {key&&<input style={{flex:1,minWidth:0}} aria-label="Pairing key" readOnly value={key} onFocus={e=>e.target.select()}/>}</div>}
      <p className="muted">Keep Studyline running. If pairing fails, reload the extension and retry. Close other Studyline instances using port 49723. Turning protection off revokes all keys.</p>
    </details>
    <p className="muted">Using Windows app limits? Choose your connected browser in Set app limits for each interval. This allows all its profiles while connected. Check foreground monitoring separately.</p>
  </Panel>
}

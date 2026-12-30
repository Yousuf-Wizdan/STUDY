import { useState, type FormEvent } from 'react'
import { BookOpen, Database, Monitor, Palette, Shield, Target, Timer } from 'lucide-react'
import { SceneChoices } from './companions'
import type { Settings, Snapshot, Subject } from '../shared/model'
import { BrowserProtection } from './browser-protection'
import { FocusLimits } from './focus-limits'
import { settingsSchema } from '../shared/model'
import { Heading, Panel, SubjectEditor, SubjectRows, Submit, num, str, val } from './ui'
import { run, useUI } from './store'
const tabs = { Appearance:Palette, Goals:Target, Timer, Desktop:Monitor, Distractions:Shield, Data:Database, Subjects:BookOpen }
const sections = {tasks:'Upcoming tasks',exams:'Exam countdown'}
const clockTime=(minutes:number)=>[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':')

const accents={Mochi:'Ink',Teal:'Honey',Blue:'Coral',Violet:'Rose'} satisfies Record<Settings['accent'],string>
export function SettingsPage({state}:{state:Snapshot}){
  const s=state.settings
  const [edit,setEdit]=useState<Subject|null|undefined>()
  const [section,setSection]=useState<keyof typeof tabs>('Appearance')
  const [saved,setSaved]=useState(false)
  const submit=<footer className="actions"><span role="status">{saved?'Changes saved':''}</span><Submit>Save changes</Submit></footer>
  const save=async (e:FormEvent<HTMLFormElement>,read:(f:FormData)=>unknown)=>{
    const result=settingsSchema.safeParse(read(val(e)))
    setSaved(false)
    if(result.success)setSaved(await run({kind:'settings',value:result.data}))
    else useUI.getState().setError('Check '+result.error.issues[0]?.path.join(' → ')+': '+result.error.issues[0]?.message)
  }
  const setting=(change:Partial<Settings>)=>void run({kind:'settings',value:{...s,...change}})
  return <div className="settings-page" onInput={()=>setSaved(false)}>
    <Heading title="Settings"/>
    <div className="settings-layout">
      <nav aria-label="Settings sections">{(Object.keys(tabs) as (keyof typeof tabs)[]).map(tab=>{
        const Icon=tabs[tab]
        return <button key={tab} className="nav" aria-current={section===tab?'page':undefined} onClick={()=>{setSaved(false);setSection(tab)}}><Icon/>{tab}</button>
      })}</nav>
      <div className="settings-body" key={section}>
      {section==='Appearance'&&<>
        <Panel title="Display" action={<small>Changes save automatically</small>}>
          <div className="settings-grid">
            <label>Color mode<select value={s.theme} onChange={e=>setting({theme:e.target.value as Settings['theme']})}>
              <option>Dark</option><option>Light</option><option value="OLED">Pure black (OLED)</option><option value="System">Match Windows</option>
            </select></label>
            <label>Text size<select value={s.font} onChange={e=>setting({font:e.target.value==='Large'?'Large':'Default'})}><option>Default</option><option>Large</option></select></label>
          </div>
          <h3>Accent color</h3>
          <div className="accent-swatches" role="group" aria-label="Accent colors">
            {(Object.keys(accents) as Settings['accent'][]).map(name=><button key={name} className={s.accent===name?'selected':''} aria-pressed={s.accent===name} onClick={()=>setting({accent:name})}><i className={'accent-chip accent-'+name.toLowerCase()}/>{accents[name]}</button>)}
          </div>
        </Panel>
        <Panel title="Study companion" action={<label className="check-label"><input type="checkbox" checked={!!s.illustrated} onChange={()=>setting({illustrated:!s.illustrated})}/>Show during study</label>}>
          {s.illustrated&&
          <SceneChoices scene={s.scene??'volt'} onSelect={key=>setting({scene:key==='volt'?null:key})}/>}
        </Panel>
        <Panel title="Show on Today">
          <div className="actions">{(Object.keys(sections) as (keyof typeof sections)[]).map(key=>
            <label className="check-label" key={key}><input type="checkbox" checked={s.sections.includes(key)} onChange={()=>setting({sections:s.sections.includes(key)?s.sections.filter(x=>x!==key):[...s.sections,key]})}/>{sections[key]}</label>
          )}</div>
        </Panel>
      </>}
  {section==='Goals'&&<Panel title="Goals and study day"><form onSubmit={event=>save(event,f=>({...s,daily:num(f,'daily'),weekly:num(f,'weekly'),rollover:Number(str(f,'rollover').slice(0,2))*60+Number(str(f,'rollover').slice(3)),zone:str(f,'zone')}))}><div className="settings-grid"><label>Daily target (minutes)<input type="number" min="0" max="1440" name="daily" defaultValue={s.daily}/></label><label>Weekly target (minutes)<input type="number" min="0" max="10080" name="weekly" defaultValue={s.weekly}/></label><label>Start of study day<input type="time" required name="rollover" defaultValue={clockTime(s.rollover)}/></label><label>Time zone<input name="zone" defaultValue={s.zone} required list="zones"/></label></div>
    <datalist id="zones">{Intl.supportedValuesOf('timeZone').map(zone=><option key={zone}>{zone}</option>)}</datalist>
    <p className="muted">Set a target to 0 to turn it off. Time before your study day starts counts toward the previous day.</p>{submit}</form></Panel>}
  {section==='Timer'&&<Panel title="Study sessions and breaks"><form onSubmit={e=>save(e,f=>({...s,idle:num(f,'idle'),notify:f.has('notify'),sound:f.has('sound'),config:{mode:str(f,'mode'),work:num(f,'work'),short:num(f,'short'),long:num(f,'long'),cycles:num(f,'cycles'),auto:f.has('auto')}}))}>
    <div className="settings-grid"><label>Default mode<select name="mode" defaultValue={s.config.mode}><option>Stopwatch</option><option>Countdown</option><option>Pomodoro</option></select></label>{[['work','Study time (min)'],['short','Short break (min)'],['long','Long break (min)'],['cycles','Sessions per long break']].map(([key,label])=><label key={key}>{label}<input name={key} type="number" min="1" max={key==='cycles'?30:1440} defaultValue={key==='work'?s.config.work:key==='short'?s.config.short:key==='long'?s.config.long:s.config.cycles}/></label>)}<label>Pause after inactivity (min)<input name="idle" type="number" min="0" max="1440" defaultValue={s.idle}/></label></div>
    <p className="muted">Stopwatch counts up. Countdown uses the study time above. Pomodoro alternates study sessions and breaks.</p>
    <p className="muted">Set inactivity to 0 to keep timing while you read away from your computer.</p>
    <label className="check-label"><input type="checkbox" name="auto" defaultChecked={s.config.auto}/> Start the next Pomodoro phase automatically</label><label className="check-label"><input type="checkbox" name="notify" defaultChecked={s.notify}/> Desktop notifications</label><label className="check-label"><input type="checkbox" name="sound" defaultChecked={s.sound}/> Play notification sound</label>{submit}
  </form></Panel>}
  {section==='Desktop'&&<><Panel title="Windows and mini timer"><div className="settings-grid">{([['tray','Minimize to the tray on close'],['startup','Launch at Windows startup'],['top','Keep mini timer on top'],['wake','Keep display awake in focus mode'],['clock','Show system clock in focus mode']] as const).map(([key,label])=><label key={key} className="check-label"><input type="checkbox" checked={s[key]} onChange={()=>setting({[key]:!s[key]})}/>{label}</label>)}<label>Mini timer opacity<select value={s.opacity} onChange={e=>setting({opacity:Number(e.target.value)})}>{[1,.9,.8,.7,.6,.5].map(n=><option key={n} value={n}>{n*100}%</option>)}</select></label></div></Panel>
  <Panel title="Global keyboard shortcuts"><form onSubmit={e=>save(e,f=>({...s,shortcuts:{timer:str(f,'timer'),mini:str(f,'mini'),main:str(f,'main'),focus:str(f,'focus')}}))}><div className="settings-grid">{([['timer','Start, pause or resume'],['mini','Toggle mini timer'],['main','Show or hide Studyline'],['focus','Toggle focus mode']] as const).map(([key,label])=><label key={key}>{label}<input name={key} defaultValue={s.shortcuts[key]} placeholder="Disabled"/></label>)}</div><p className="muted">Leave a field empty to disable the shortcut. Ctrl+K opens search while Studyline is focused.</p>{state.shortcutErrors.length>0&&<p className="notice">Unavailable shortcuts · {state.shortcutErrors.join(', ')}</p>}{submit}</form></Panel></>}
  {section==='Distractions'&&<BrowserProtection browser={state.browser}/>}
  {section==='Distractions'&&state.guard==='off'&&<Panel title="App limits in focus mode">
    {state.running&&state.active?.kind==='study'?<FocusLimits state={state}/>:<p>Start studying to choose which apps and websites you can use during the session.</p>}
  </Panel>}
  {section==='Distractions'&&<Panel title="App monitoring"><form key={s.policy+' '+s.appList} onSubmit={e=>save(e,f=>({...s,policy:str(f,'policy'),listMode:str(f,'listMode'),appList:str(f,'list')}))}><div className="settings-grid"><label>Monitoring mode<select name="policy" defaultValue={s.policy}><option>Off</option><option>Monitor</option><option>Warning</option><option>Strict</option></select></label><label>Application list<select name="listMode" defaultValue={s.listMode}><option value="Blacklist">Flag listed apps</option><option value="Whitelist">Allow only listed apps</option></select></label></div><label>App filenames, one per line<textarea name="list" defaultValue={s.appList} placeholder="Discord.exe"/></label><p className="muted">While a study interval runs, Studyline checks the foreground app name. Flagged names stay on this device. Strict mode pauses study time when it detects a flagged app. Use Stop monitoring to exit.</p><div className="actions"><button type="button" onClick={()=>void run({kind:'file',action:'pick-app'})}>Choose app</button><button type="button" onClick={()=>setting({policy:'Off'})}>Stop monitoring</button></div>{submit}</form></Panel>}
  {section==='Data'&&<>
    <Panel title="Backups and exports">
      <label className="check-label"><input type="checkbox" checked={s.backup} onChange={()=>setting({backup:!s.backup})}/> Keep daily JSON backups on this device</label>
      <p className="muted">Use JSON or SQLite for a full backup. Export sessions as CSV for a spreadsheet.</p>
      <div className="actions">{([['backup','Export JSON'],['sqlite','Back up SQLite'],['csv','Export CSV']] as const).map(([action,label])=><button key={action} onClick={()=>void run({kind:'file',action})}>{label}</button>)}</div>
    </Panel>
    <Panel title="Restore a backup">
      <p className="muted">Restoring replaces your local records and settings. Export a backup first to keep a copy.</p>
      <div className="actions"><button onClick={()=>void run({kind:'file',action:'restore'})}>Import JSON</button><button onClick={()=>void run({kind:'file',action:'sqlite-restore'})}>Restore SQLite</button></div>
    </Panel>
    <Panel title="Delete local records">
      <p className="muted">This removes all subjects, tasks, exams and session history. Settings and existing backups stay on this device.</p>
      <button className="danger" onClick={()=>void run({kind:'file',action:'clear'})}>Delete study records</button>
    </Panel>
  </>}
  {section==='Subjects'&&<Panel title="Subjects" action={<button className="primary" onClick={()=>setEdit(null)}>Add subject</button>}>{!state.data.subjects.length&&<p className="muted">Add your first subject to track study time and set a daily target.</p>}<SubjectRows state={state} onEdit={setEdit}/>{state.data.subjects.filter(x=>x.archived).map(x=><button className="row-button" key={x.id} onClick={()=>setEdit(x)}>{x.name} <small>Archived</small></button>)}</Panel>}
  {edit!==undefined&&<SubjectEditor state={state} value={edit} close={()=>setEdit(undefined)}/>}
      </div>
    </div>
  </div>
}

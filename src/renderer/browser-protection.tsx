import { useState, type ComponentType } from 'react'
import type { BrowserStatus } from '../shared/model'
import { normalizeDomains } from '../../extension/blocking'
import { BlockedSitesSettings } from '../../extension/blocking/settings'
import { youtubeCleanSettings, type YouTubeCleanSettings } from '../../extension/youtube-clean/settings'
import { CourseSettings, approvals } from '../../extension/youtube-policy/settings'
import { Panel } from './ui'
import { run, useUI } from './store'

type Preferences = BrowserStatus['settings']
type Change = (patch: Partial<Preferences>) => Promise<boolean>
type SettingsPanel = ComponentType<{ settings: Preferences; change: Change }>

function BlockedSites({ settings, change }: { settings: Preferences; change: Change }) {
  return <BlockedSitesSettings domains={settings.blockedDomains} onSave={async domains => {
    if (!await change({ blockedDomains: normalizeDomains(domains) })) throw new Error('Save failed')
  }}/>
}

function Courses({ change }: { settings: Preferences; change: Change }) {
  const [notice, setNotice] = useState('')
  return <>
    <CourseSettings onChange={items => { void change(approvals(items)) }} onOpen={url => {
      void navigator.clipboard?.writeText(url).then(() =>
        setNotice('Link copied. Paste it into Chrome or Edge while protection is on.')).catch(() =>
        setNotice('Copy this link into the protected browser: ' + url))
    }}/>
    {notice && <p role="status" className="muted">{notice}</p>}
  </>
}

function CleanLayout({ settings, change }: { settings: Preferences; change: Change }) {
  return <fieldset>
    <legend>YouTube Study Mode layout</legend>
    <div className="settings-grid">
      {(Object.entries(youtubeCleanSettings) as [keyof YouTubeCleanSettings, string][]).map(([key, label]) =>
        <label className="check-label" key={key}>
          <input type="checkbox" checked={settings.clean[key]} onChange={() => {
            void change({ clean: { ...settings.clean, [key]: !settings.clean[key] } })
          }}/>{label}
        </label>)}
    </div>
  </fieldset>
}

const featurePanels: Record<string, SettingsPanel> = {
  blocking: BlockedSites,
  courses: Courses,
  clean: CleanLayout
}

const labels = { off: 'Off', connected: 'Connected', disconnected: 'Waiting for a browser', unavailable: 'Local port unavailable' }
export function BrowserProtection({ browser: { settings, status } }: { browser: BrowserStatus }) {
  const [key, setKey] = useState('')
  const change: Change = patch => run({ kind: 'browser-settings', value: { ...settings, ...patch } })
  const reveal = async () => {
    if (key) { setKey(''); return }
    try { setKey(await window.studyline.pairingKey()) }
    catch { useUI.getState().setError('Could not read the pairing key. Turn browser protection off and on again.') }
  }
  return <Panel title="Browser protection" action={<strong role="status">{labels[status]}</strong>}>
    <div className="settings-grid">
      <label className="check-label"><input type="checkbox" checked={settings.enabled} onChange={() => { setKey(''); void change({ enabled: !settings.enabled }) }}/>Enable browser protection</label>
      <label>Protection level<select value={settings.protection} onChange={e => {
        const value = e.target.value
        if (value === 'gentle' || value === 'strict' || value === 'deep') void change({ protection: value })
      }}><option value="gentle">Gentle</option><option value="strict">Strict</option><option value="deep">Deep</option></select></label>
      <label className="check-label"><input type="checkbox" checked={settings.youtubeStudyMode} onChange={() => void change({ youtubeStudyMode: !settings.youtubeStudyMode })}/>YouTube Study Mode</label>
    </div>
    <p>During a protected study session, paired Chrome and Edge profiles redirect blocked sites, restrict YouTube to approved lectures and hide feed distractions. Access returns on pause, break and finish. Only your local device stores these lists.</p>
    {Object.entries(featurePanels).map(([id, Feature]) => <Feature key={id} settings={settings} change={change}/>)}
    <details open={status === 'disconnected' || status === 'unavailable'}>
      <summary>Connect Chrome or Edge</summary>
      <ol>
        <li>Open chrome://extensions or edge://extensions and enable Developer mode.</li>
        <li>Choose Load unpacked and select the built dist/extension folder.</li>
        <li>Enable browser protection here. Paste the private key into the Studyline popup in each profile.</li>
      </ol>
      {settings.enabled && <div className="actions"><button onClick={() => void reveal()}>{key ? 'Hide key' : 'Show pairing key'}</button>
        {key && <input style={{ flex: 1, minWidth: 0 }} aria-label="Pairing key" readOnly value={key} onFocus={e => e.target.select()}/>}</div>}
      <p className="muted">Keep Studyline running. If pairing fails, reload the extension and retry. Close other Studyline instances using port 49723. Turning protection off revokes all keys.</p>
    </details>
    <p className="muted">Using Windows app limits? Choose your connected browser in Set app limits for each interval. This allows all its profiles while connected. Check foreground monitoring separately.</p>
  </Panel>
}

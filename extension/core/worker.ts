import { connect } from './channel'
import { pairingKey, type Update } from './contract'
import { modules } from './registry'
import { createRuntime } from './runtime'
import { evaluateDomain } from '../blocking'
import { evaluateYouTube } from '../youtube-policy'
import { createUnlockController } from '../unlock'
import { mountYouTubeClean } from '../youtube-clean'
import { mountIntervention } from '../intervention'

// One registry, one session state. The policy functions are shared with the
// independent feature test harnesses; the browser-specific guard is local.
Object.assign(modules, {
  evaluateDomain,
  evaluateYouTube,
  createUnlockController,
  mountYouTubeClean,
  mountIntervention
})

let channel: ReturnType<typeof connect> | undefined
let current: Update | null = null
let key = ''
const popups = new Set<chrome.runtime.Port>()
const alarm = 'studyline-reconnect'
const runtime = createRuntime({
  chrome: chrome as unknown as Parameters<typeof createRuntime>[0]['chrome'],
  openDesktop: () => channel?.open(),
  exitProtection: sessionId => channel?.requestExit(sessionId) ?? Promise.resolve(false),
  onFailure: error => console.warn('Studyline Focus Guard:', error)
})
const runtimeConnect = (port: chrome.runtime.Port) => runtime.connect(port as unknown as Parameters<typeof runtime.connect>[0])

function notify(port: chrome.runtime.Port) {
  port.postMessage({
    current,
    paired: !!key,
    connecting: !!channel && !current,
    policies: !!(modules.evaluateDomain || modules.evaluateYouTube)
  })
}
function publish(value: Update | null) {
  current = value
  popups.forEach(notify)
  void runtime.update(value)
}
function retry() {
  if (!key || channel) return
  channel = connect(key, publish, () => {
    channel = undefined
    publish(null)
  })
  popups.forEach(notify)
}
async function load() {
  await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
  const saved = pairingKey.safeParse((await chrome.storage.local.get('key')).key)
  if (saved.success) {
    key = saved.data
    if (!await chrome.alarms.get(alarm)) await chrome.alarms.create(alarm, { periodInMinutes: 1 })
    retry()
  }
}
// Notify on connect immediately; hydration notifies again when it finishes.
// This survives an MV3 worker that wakes from suspension with empty state.
let ready = load().then(() => popups.forEach(notify))
chrome.alarms.onAlarm.addListener(event => { if (event.name === alarm) retry() })
chrome.runtime.onStartup.addListener(retry)
chrome.runtime.onInstalled.addListener(retry)
chrome.runtime.onConnect.addListener(port => {
  const sender = port.sender
  if (sender?.id !== chrome.runtime.id) return port.disconnect()
  if (port.name === 'popup') {
    if (sender.url !== chrome.runtime.getURL('popup.html')) return port.disconnect()
    popups.add(port)
    notify(port)
    port.onDisconnect.addListener(() => popups.delete(port))
    port.onMessage.addListener(input => {
      if (input === 'open') { channel?.open(); return }
      if (input === 'retry') { retry(); return }
      if (input === 'forget') {
        ready = ready.then(async () => {
          key = ''
          channel?.close()
          publish(null)
          await chrome.alarms.clear(alarm)
          await chrome.storage.local.remove('key')
        })
        return
      }
      const parsed = pairingKey.safeParse(input)
      if (!parsed.success) return
      ready = ready.then(async () => {
        await chrome.storage.local.set({ key: parsed.data })
        key = parsed.data
        channel?.close()
        await chrome.alarms.create(alarm, { periodInMinutes: 1 })
        retry()
      })
    })
    return
  }
  // The runtime owns study pages and the intervention view.
  runtimeConnect(port)
})

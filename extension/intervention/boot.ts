/** Trusted extension page. All approval, session and destination data comes from the worker. */
import { mountIntervention } from './index'
import type { BlockContext } from '../core/contract'
import type { InterventionUnlockView, InterventionView } from '../core/runtime'

const root = document.getElementById('root')!
const port = chrome.runtime.connect({ name: 'intervention' })
const absent: BlockContext = {
  sessionId: '', tabId: -1, url: '', reason: 'blocked-domain', createdAt: Date.now()
}
let signature = ''
let dispose: (() => void) | undefined
let renderUnlock: ((view: InterventionUnlockView | null) => void) | undefined

function mount(value: InterventionView) {
  const next = JSON.stringify([value.state, value.context, value.connected, value.resource])
  if (next === signature) return
  signature = next
  renderUnlock = undefined
  dispose?.()
  dispose = mountIntervention(root, value.context ?? absent, value.state, {
    returnToStudy: async () => { port.postMessage({ type: 'return' }) },
    saveForLater: async () => { port.postMessage({ type: 'save' }) },
    requestUnlock: async () => { port.postMessage({ type: 'unlock', action: 'read' }) },
    connected: value.connected,
    resource: value.resource,
    elapsedMs: value.elapsedMs,
    unlock: {
      subscribe(render) {
        renderUnlock = render
        return () => { if (renderUnlock === render) renderUnlock = undefined }
      },
      async submit(kind, reason) {
        const action = kind === 'reason' ? 'submit' : kind === 'deep' ? 'deep-confirm' : kind === 'emergency' ? 'emergency' : 'start'
        port.postMessage({ type: 'unlock', action, reason })
      },
      cancel() { port.postMessage({ type: 'unlock', action: 'cancel' }) }
    }
  })
}

port.onMessage.addListener(message => {
  if (message && 'context' in message) mount(message as InterventionView)
  else if (message && (message as { type?: string }).type === 'unlock') {
    const view = (message as { view?: InterventionUnlockView | null }).view ?? null
    renderUnlock?.(view)
  }
})
port.onDisconnect.addListener(() => { dispose?.(); dispose = undefined })
window.addEventListener('pagehide', () => { dispose?.(); port.disconnect() })

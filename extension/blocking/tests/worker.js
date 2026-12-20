import { createDomainGuard } from '../browser'
import { suggestedDomains } from '../index'

const browser = globalThis.chrome
const initial = { active: false, phase: 'idle', sessionId: null, blockedDomains: [...suggestedDomains] }
globalThis.boot = crypto.randomUUID()
globalThis.failures = 0
globalThis.guard = createDomainGuard(browser, 'stop.html',
  browser.storage.session.get('fixture').then(({ fixture }) => fixture ?? initial),
  () => { globalThis.failures++ })
globalThis.change = async patch => {
  const state = { ...initial, active: true, phase: 'study', sessionId: 'A', ...patch }
  await browser.storage.session.set({ fixture: state })
  return globalThis.guard.update(state)
}
browser.runtime.onMessage.addListener((message, sender, reply) => {
  if (message !== 'wake' || sender.url !== browser.runtime.getURL('stop.html#study')) return
  globalThis.guard.ready.then(() => reply(globalThis.boot))
  return true
})

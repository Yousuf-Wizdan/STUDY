import { protecting, type PageMessage } from './contract'
import { mountYouTubeClean } from '../youtube-clean'
import { mountYouTubeGuard } from '../youtube-policy/guard'

const port = chrome.runtime.connect({ name: 'study-page' })
let cleanCleanup: (() => void) | undefined
let policy: ReturnType<typeof mountYouTubeGuard> | undefined
let session: string | null = null
let deadline: number | undefined
let latest: PageMessage | undefined

function release() {
  clearTimeout(deadline)
  deadline = undefined
  policy?.dispose()
  policy = undefined
  cleanCleanup?.()
  cleanCleanup = undefined
  session = null
}
port.onDisconnect.addListener(release)
port.onMessage.addListener((value: PageMessage) => {
  latest = value
  clearTimeout(deadline)
  const state = value.update?.state
  if (!state || !protecting(state) || value.update!.expires <= Date.now()) return release()
  const { expires } = value.update!
  deadline = window.setTimeout(release, Math.min(expires, state.endsAt ?? expires) - Date.now())
  if (session !== state.sessionId) {
    policy?.dispose()
    policy = undefined
    session = state.sessionId
  }
  if (!policy) {
    policy = mountYouTubeGuard(document, state, {
      evidence: () => ({ ...latest?.evidence }),
      replaceCourse: (playlist, ids) => port.postMessage({ kind: 'course', playlist, ids }),
      onDecision: (url, decision) => {
        if (decision.action === 'block') port.postMessage({ kind: 'decision', url, reason: decision.reason })
      },
      hasOverride: (url, reason) => latest?.overrides.some(item =>
        item.url === url && item.reason === reason) ?? false
    })
  } else policy.update(state)
  cleanCleanup ??= mountYouTubeClean(document, state, {
    settings: value.clean,
    returnToLecture: async () => { port.postMessage({ kind: 'return' }) }
  })
})
window.addEventListener('pagehide', release)

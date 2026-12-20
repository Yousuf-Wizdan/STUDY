import { createLaterList, mountIntervention, type UnlockView } from '../index'

const state = {
  version: 1, sessionId: 'study', revision: 1, active: true, phase: 'study',
  subject: 'Operating Systems', task: 'CPU Scheduling — Lecture 12', endsAt: Date.now() + 1938000,
  protection: 'strict', blockedDomains: ['kick.com'], approvedVideoIds: [], approvedPlaylistIds: [],
  youtubeStudyMode: true
} as const
const block = {
  sessionId: 'study', tabId: 1, url: 'https://kick.com/channel?token=private',
  reason: 'blocked-domain', createdAt: Date.now()
} as const

const root = document.getElementById('root')!
const later = createLaterList()
const events: string[] = []
const subscribers = new Set<(view: UnlockView | null) => void>()
function emit(view: UnlockView | null) {
  subscribers.forEach(render => render(view))
}
let cleanup = () => {}
function mount(session = {}, context = {}, overrides = {}) {
  cleanup()
  const current = { ...state, ...session }
  const destination = { ...block, ...context }
  cleanup = mountIntervention(root, destination, current, {
    resource: 'lecture',
    async returnToStudy() { events.push('return') },
    async saveForLater() { await later.save(destination.url) },
    async requestUnlock() {
      events.push('request')
      emit(current.protection === 'strict' ? { kind: 'countdown', seconds: 15 } : { kind: current.protection })
    },
    unlock: {
      subscribe(render) {
        subscribers.add(render)
        return () => subscribers.delete(render)
      },
      async submit(kind, reason) { events.push(reason ?? kind) },
      cancel() { events.push('cancel') }
    },
    ...overrides
  })
}
Object.assign(window, { mount, emit, events, later, subscribers, dispose: () => cleanup() })
mount()

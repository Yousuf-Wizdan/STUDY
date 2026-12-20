import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRuntime, type ExtensionChrome, type Tab } from '../extension/core/runtime'
import { defaultClean, type FocusState, type Update } from '../extension/core/contract'

type Listener = (...args: unknown[]) => void
type Bag = { addListener(fn: Listener): void; removeListener(fn: Listener): void; fire(...args: unknown[]): void }
const bag = (): Bag & { listenerCount(): number } => {
  const listeners = new Set<Listener>()
  return {
    addListener(fn) { listeners.add(fn) },
    removeListener(fn) { listeners.delete(fn) },
    fire(...args) { for (const fn of [...listeners]) fn(...args) },
    listenerCount() { return listeners.size }
  }
}
function harness() {
  const store = new Map<string, unknown>()
  const area = {
    async get(key: string) { return store.has(key) ? { [key]: store.get(key) } : {} },
    async set(values: Record<string, unknown>) { for (const [key, value] of Object.entries(values)) store.set(key, value) },
    async remove(keys: string | string[]) { for (const key of Array.isArray(keys) ? keys : [keys]) store.delete(key) },
    async getKeys() { return [...store.keys()] }
  }
  const rules: Array<{ id: number; priority: number }> = []
  const tabs = new Map<number, Tab>([
    [1, { id: 1, windowId: 1, url: 'https://kick.com/' }],
    [2, { id: 2, windowId: 1, url: 'https://www.youtube.com/watch?v=BBBBBBBBBBB' }],
    [3, { id: 3, windowId: 2, url: 'https://example.org/notes.pdf' }]
  ])
  const updated = bag(), removed = bag(), alarm = bag(), connect = bag(), redirect = bag()
  const calls: string[] = []
  const chrome: ExtensionChrome = {
    runtime: { id: 'studyline', getURL: path => 'chrome-extension://studyline/' + path, onConnect: connect as never },
    storage: { local: area, session: area },
    alarms: {
      async create(name) { calls.push('alarm:' + name) },
      async clear(name) { calls.push('clear:' + name); return true },
      onAlarm: alarm as never
    },
    tabs: {
      async query() { return [...tabs.values()] },
      async get(id) { return tabs.get(id) },
      async update(id, changes) {
        const tab = tabs.get(id)
        if (!tab) return
        const change = changes as { url?: string }
        if (change.url !== undefined) {
          tab.url = change.url
          updated.fire(id, { url: change.url }, tab)
        }
        return tab
      },
      async create(options) {
        const id = Math.max(0, ...tabs.keys()) + 1
        const tab = { id, windowId: 1, url: (options as { url: string }).url }
        tabs.set(id, tab)
        return tab
      },
      onUpdated: updated as never,
      onRemoved: removed as never
    },
    windows: { async update() { calls.push('focus-window') } },
    declarativeNetRequest: {
      async updateSessionRules(change) {
        const next = change as { removeRuleIds: number[]; addRules: Array<{ id: number; priority: number }> }
        for (const id of next.removeRuleIds) {
          const index = rules.findIndex(rule => rule.id === id)
          if (index >= 0) rules.splice(index, 1)
        }
        rules.splice(0, rules.length, ...next.addRules)
      }
    },
    webRequest: { onBeforeRedirect: redirect as never }
  }
  const exitProtection = vi.fn(async (sessionId: string) => !!sessionId)
  const openDesktop = vi.fn()
  const runtime = createRuntime({ chrome, openDesktop, exitProtection })
  chrome.runtime.onConnect.addListener(runtime.connect)
  const port = (name: string, sender: object) => {
    const messages: unknown[] = []
    const incoming = bag()
    const instance = {
      name, sender, postMessage(value: unknown) { messages.push(value) },
      onMessage: incoming, onDisconnect: bag(), disconnect() {}
    }
    connect.fire(instance)
    return { messages, send: (value: unknown) => incoming.fire(value) }
  }
  return { chrome, tabs, rules, calls, runtime, port, exitProtection, openDesktop, updated, removed, alarm, redirect }
}

const study = (patch: Partial<FocusState> = {}): FocusState => ({
  version: 1, sessionId: 's1', revision: 1, active: true, phase: 'study',
  subject: 'Operating Systems', task: 'Lecture 04', endsAt: null,
  protection: 'strict', blockedDomains: [], approvedVideoIds: [], approvedPlaylistIds: [],
  youtubeStudyMode: true, ...patch
})
const update = (state: FocusState, revision = 1): Update => ({
  state: { ...state, revision }, expires: Date.now() + 45_000, clean: defaultClean
})
const flush = () => new Promise(resolve => setImmediate(resolve))
const intervention = 'chrome-extension://studyline/intervention.html#study'

beforeEach(() => vi.useRealTimers())

describe('Phase 1 Focus Guard integration', () => {
  it('blocks a configured domain once and exposes a trusted intervention context', async () => {
    const h = harness()
    await h.runtime.update(update(study({ blockedDomains: ['kick.com'] })))
    await flush()
    expect(h.rules.some(rule => rule.id === 20001 && rule.priority === 1)).toBe(true)
    expect(h.tabs.get(1)!.url).toBe(intervention)
    const view = await h.runtime.view(1)
    expect(view.context).toMatchObject({ sessionId: 's1', tabId: 1, reason: 'blocked-domain' })
    expect(view.state.subject).toBe('Operating Systems')
    expect(view.connected).toBe(true)
    expect(view.resource).toBe('study')
    await h.runtime.dispose()
  })

  it('keeps approved lectures and course evidence, but not a copied playlist parameter', async () => {
    const h = harness()
    await h.runtime.update(update(study({ approvedVideoIds: ['AAAAAAAAAAA'], approvedPlaylistIds: ['PLcourses'] })))
    await flush()
    await h.runtime.navigate(2, 'https://www.youtube.com/watch?v=BBBBBBBBBBB&list=PLcourses')
    await flush()
    expect(h.tabs.get(2)!.url).toBe(intervention)
    expect((await h.runtime.view(2)).context?.reason).toBe('youtube-unapproved')

    h.tabs.get(2)!.url = 'https://www.youtube.com/watch?v=AAAAAAAAAAA'
    await h.runtime.navigate(2, h.tabs.get(2)!.url!)
    await flush()
    expect(h.tabs.get(2)!.url).toContain('watch?v=AAAAAAAAAAA')
    expect((await h.runtime.view(2)).context).toBeNull()

    const page = h.port('study-page', {
      id: 'studyline', frameId: 0, tab: { id: 2 },
      url: 'https://www.youtube.com/watch?v=BBBBBBBBBBB&list=PLcourses'
    })
    page.send({ kind: 'course', playlist: 'PLcourses', ids: ['BBBBBBBBBBB'] })
    await flush()
    h.tabs.get(2)!.url = 'https://www.youtube.com/watch?v=BBBBBBBBBBB&list=PLcourses'
    await h.runtime.navigate(2, h.tabs.get(2)!.url!)
    await flush()
    expect(h.tabs.get(2)!.url).toContain('watch?v=BBBBBBBBBBB')
    await h.runtime.dispose()
  })

  it('blocks Shorts, live pages and feeds during study', async () => {
    const h = harness()
    await h.runtime.update(update(study({ approvedVideoIds: ['AAAAAAAAAAA'] })))
    await flush()
    for (const [id, url, reason] of [
      [4, 'https://www.youtube.com/shorts/AAAAAAAAAAA', 'youtube-shorts'],
      [5, 'https://www.youtube.com/live/AAAAAAAAAAA', 'youtube-live'],
      [6, 'https://www.youtube.com/', 'youtube-feed']
    ] as const) {
      h.tabs.set(id, { id, windowId: 1, url })
      await h.runtime.navigate(id, url)
      await flush()
      expect((await h.runtime.view(id)).context?.reason).toBe(reason)
      expect(h.tabs.get(id)!.url).toBe(intervention)
    }
    await h.runtime.dispose()
  })

  it('enforces a gentle exception with a browser rule and restores protection at session end', async () => {
    const h = harness()
    await h.runtime.update(update(study({ protection: 'gentle', blockedDomains: ['kick.com'] })))
    await flush()
    const view = h.port('intervention', {
      id: 'studyline', frameId: 0, tab: { id: 1 }, url: intervention
    })
    await flush()
    view.send({ type: 'unlock', action: 'start' })
    await flush()
    await flush()
    expect(h.rules.some(rule => rule.id === 20002 && rule.priority === 2)).toBe(true)
    expect(h.tabs.get(1)!.url).toBe('https://kick.com/')
    await h.runtime.update(update(study({ protection: 'gentle', blockedDomains: ['kick.com'] }), 2))
    await flush()
    await h.runtime.update(update(study({ sessionId: 's2', protection: 'gentle', blockedDomains: ['kick.com'] }), 3))
    await flush()
    expect(h.rules.some(rule => rule.id === 20002)).toBe(false)
    await h.runtime.dispose()
  })

  it('acknowledges a deliberate Deep Focus exit and releases rules on pause, disconnect and cleanup', async () => {
    const h = harness()
    await h.runtime.update(update(study({ protection: 'deep', blockedDomains: ['kick.com'] })))
    await flush()
    const view = h.port('intervention', {
      id: 'studyline', frameId: 0, tab: { id: 1 }, url: intervention
    })
    await flush()
    view.send({ type: 'unlock', action: 'emergency' })
    await flush()
    await flush()
    expect(h.exitProtection).toHaveBeenCalledWith('s1')

    await h.runtime.update(update(study({ active: false, phase: 'paused', blockedDomains: ['kick.com'] }), 2))
    await flush()
    expect(h.rules.length).toBe(0)
    await h.runtime.update(null)
    await flush()
    expect((await h.runtime.view(1)).connected).toBe(false)
    expect((await h.runtime.view(1)).context).toBeNull()
    await h.runtime.dispose()
    expect(h.updated.listenerCount?.() ?? 0).toBe(0)
  })
})

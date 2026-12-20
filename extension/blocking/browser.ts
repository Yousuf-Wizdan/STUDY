import { matchesDomain, protectedDomains, type DomainState } from './index'

type Snapshot = DomainState & { sessionId: string | null }
export type DomainBlockContext = {
  sessionId: string
  tabId: number
  url: string
  reason: 'blocked-domain'
  createdAt: number
}
type Tab = {
  id?: number
  url?: string
  pendingUrl?: string
  mutedInfo?: { muted: boolean; extensionId?: string }
}
type Redirect = { tabId: number; url: string; redirectUrl: string }
type TabUpdate = (id: number, change: { url?: string; status?: string }, tab: Tab) => void
type Listener<T> = { addListener(fn: T): void; removeListener(fn: T): void }
type Rule = {
  id: number
  priority: number
  action: { type: 'redirect'; redirect: { url: string } } | { type: 'allow' }
  condition: { resourceTypes: ['main_frame']; requestDomains?: string[]; tabIds?: number[]; urlFilter?: string }
}

export type BlockingBrowser = {
  runtime: { id: string; getURL(path: string): string }
  declarativeNetRequest: {
    updateSessionRules(change: { removeRuleIds: number[]; addRules: Rule[] }): Promise<void>
  }
  storage: { session: {
    get(key: string): Promise<Record<string, unknown>>
    set(values: Record<string, DomainBlockContext>): Promise<void>
    remove(key: string | string[]): Promise<void>
    getKeys(): Promise<string[]>
  } }
  tabs: {
    query(query: object): Promise<Tab[]>
    get(id: number): Promise<Tab>
    update(id: number, changes: { url?: string; muted?: boolean }): Promise<unknown>
    onUpdated: Listener<TabUpdate>
    onRemoved: Listener<(id: number) => void>
  }
  webRequest: { onBeforeRedirect: {
    addListener(fn: (event: Redirect) => void, filter: { urls: string[]; types: ['main_frame'] }): void
    removeListener(fn: (event: Redirect) => void): void
  } }
  alarms: {
    create(name: string, info: { when: number }): Promise<void>
    clear(name: string): Promise<boolean>
    onAlarm: Listener<(alarm: { name: string }) => void>
  }
}

const blockId = 20001
const unlockId = 20002
const alarmName = 'blocking.revoke'
const prefix = 'blocking.context.'
const key = (id: number) => prefix + id
type Grant = { tabId: number; origin: string; expiresAt: number }

export function createDomainGuard(browser: BlockingBrowser, interventionPath: string,
  initial: Promise<Snapshot>, onFailure: () => void) {
  const { tabs, alarms, webRequest, declarativeNetRequest } = browser
  const storage = browser.storage.session
  const intervention = browser.runtime.getURL(interventionPath) + '#study'
  let sessionId: string | null = null
  let domains: string[] = []
  let grant: Grant | undefined
  const contexts = new Set<number>()
  let disposed = false
  let synchronized = false
  let queue = Promise.resolve()

  function enqueue<T>(work: () => Promise<T>) {
    const result = queue.then(work)
    queue = result.then(() => {}, () => {
      synchronized = false
      onFailure()
    })
    return result
  }

  async function install(next: string[], exception?: Grant) {
    const addRules: Rule[] = []
    if (next.length) addRules.push({
      id: blockId, priority: 1, action: { type: 'redirect', redirect: { url: intervention } },
      condition: { resourceTypes: ['main_frame'], requestDomains: next }
    })
    if (exception) addRules.push({
      id: unlockId, priority: 2, action: { type: 'allow' },
      condition: { resourceTypes: ['main_frame'], tabIds: [exception.tabId], urlFilter: '|' + exception.origin + '/' }
    })
    await declarativeNetRequest.updateSessionRules({ removeRuleIds: [blockId, unlockId], addRules })
    domains = next
    grant = exception
    if (!exception) await alarms.clear(alarmName)
  }

  function blocked(id: number, address?: string) {
    if (!address || !domains.length) return null
    const url = URL.parse(address)
    if (!url || !matchesDomain(url, domains)) return null
    if (grant?.tabId === id && grant.origin === url.origin && grant.expiresAt > Date.now()) return null
    return url
  }

  async function forget(id: number) {
    if (!contexts.has(id)) return
    await storage.remove(key(id))
    contexts.delete(id)
  }

  async function remember(tabId: number, url: URL) {
    if (!sessionId || url.username || url.password) {
      await forget(tabId)
      return
    }
    try {
      await storage.set({ [key(tabId)]: {
        sessionId, tabId, url: url.href, reason: 'blocked-domain', createdAt: Date.now()
      } })
    } catch {
      await forget(tabId)
      throw new Error('Could not save intervention context')
    }
    contexts.add(tabId)
  }

  async function checkTab(id: number) {
    const tab = await tabs.get(id).catch(() => null)
    if (!tab) return
    const url = blocked(id, tab.url)
    if (!url) {
      if (tab.mutedInfo?.extensionId === browser.runtime.id && tab.mutedInfo.muted) {
        await tabs.update(id, { muted: false })
      }
      if (tab.url !== intervention && !tab.pendingUrl) await forget(id)
      return
    }
    try {
      if (!tab.mutedInfo?.muted) await tabs.update(id, { muted: true })
      await remember(id, url)
    } finally {
      await tabs.update(id, { url: intervention })
    }
  }

  async function sweep() {
    const open = await tabs.query({})
    const results = await Promise.allSettled(open.map(tab => {
      if (tab.id !== undefined && (blocked(tab.id, tab.url) || tab.mutedInfo?.extensionId === browser.runtime.id)) {
        return checkTab(tab.id)
      }
    }))
    if (results.some(result => result.status === 'rejected')) throw new Error('Could not update all open tabs')
  }

  async function apply(state: Snapshot, startup = false) {
    const next = protectedDomains(state).sort()
    const id = next.length ? state.sessionId : null
    if (!startup && synchronized && id === sessionId && next.join() === domains.join()) return
    synchronized = false
    await install(next)
    sessionId = id
    try {
      const keys = (await storage.getKeys()).filter(name => name.startsWith(prefix))
      contexts.clear()
      if (startup && id) {
        for (const name of keys) {
          const tabId = Number(name.slice(prefix.length))
          if (await context(tabId)) contexts.add(tabId)
          else await storage.remove(name)
        }
      } else if (keys.length) await storage.remove(keys)
    } finally {
      await sweep()
    }
    synchronized = true
  }

  async function revoke() {
    if (!grant) return
    const { tabId } = grant
    await install(domains)
    await checkTab(tabId)
  }

  function redirected(event: Redirect) {
    if (event.tabId < 0 || (synchronized && !domains.length)) return
    const destination = event.redirectUrl === intervention ? event.url : event.redirectUrl
    void enqueue(async () => {
      const url = blocked(event.tabId, destination)
      if (url) await remember(event.tabId, url)
    })
  }

  const updated: TabUpdate = (id, change, tab) => {
    if (!change.url && change.status !== 'complete') return
    if (synchronized && !domains.length && tab.mutedInfo?.extensionId !== browser.runtime.id) return
    void enqueue(async () => {
      if (contexts.has(id) || tab.mutedInfo?.extensionId === browser.runtime.id || blocked(id, tab.url)) {
        await checkTab(id)
      }
    })
  }

  function removed(id: number) {
    if (synchronized && !domains.length) return
    void enqueue(async () => {
      if (grant?.tabId === id) await revoke()
      await forget(id)
    })
  }

  function alarm({ name }: { name: string }) {
    if (name === alarmName) void enqueue(revoke)
  }

  async function context(tabId: number) {
    if (!sessionId || !Number.isSafeInteger(tabId) || tabId < 0) return null
    const tab = await tabs.get(tabId).catch(() => null)
    if (tab?.url !== intervention || tab.pendingUrl) return null
    const value = (await storage.get(key(tabId)))[key(tabId)] as Partial<DomainBlockContext> | undefined
    if (value?.sessionId !== sessionId || value.tabId !== tabId || value.reason !== 'blocked-domain'
      || typeof value.createdAt !== 'number' || !Number.isSafeInteger(value.createdAt)
      || value.createdAt < 0 || typeof value.url !== 'string') return null
    const url = blocked(tabId, value.url)
    if (!url || url.username || url.password || url.href !== value.url) return null
    return { sessionId, tabId, url: value.url, reason: value.reason, createdAt: value.createdAt }
  }

  webRequest.onBeforeRedirect.addListener(redirected, { urls: ['http://*/*', 'https://*/*'], types: ['main_frame'] })
  tabs.onUpdated.addListener(updated)
  tabs.onRemoved.addListener(removed)
  alarms.onAlarm.addListener(alarm)
  const idle: Snapshot = { sessionId: null, active: false, phase: 'idle', blockedDomains: [] }
  const ready = enqueue(async () => {
    const state = await initial.catch(async () => {
      await apply(idle, true)
      throw new Error('Could not load focus state')
    })
    await apply(state, true)
  })

  return {
    ready,
    update(state: Snapshot) {
      if (disposed) throw new Error('Domain guard closed')
      return enqueue(() => apply(state))
    },
    getContext(tabId: number) {
      return enqueue(() => context(tabId))
    },
    allowTemporary(approved: DomainBlockContext, expiresAt: number) {
      return enqueue(async () => {
        const current = await context(approved.tabId)
        if (disposed || grant || !current || current.sessionId !== approved.sessionId
          || current.url !== approved.url || current.createdAt !== approved.createdAt
          || approved.reason !== current.reason || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return false
        const { tabId, url } = current
        await alarms.create(alarmName, { when: expiresAt })
        try {
          await install(domains, { tabId, origin: new URL(url).origin, expiresAt })
          await forget(tabId)
          await tabs.update(tabId, { url })
          return true
        } catch {
          if (grant) await revoke()
          else await alarms.clear(alarmName)
          throw new Error('Could not open temporary access')
        }
      })
    },
    revokeTemporary: () => enqueue(revoke),
    dispose() {
      disposed = true
      webRequest.onBeforeRedirect.removeListener(redirected)
      tabs.onUpdated.removeListener(updated)
      tabs.onRemoved.removeListener(removed)
      alarms.onAlarm.removeListener(alarm)
      return enqueue(() => apply(idle, true))
    }
  }
}

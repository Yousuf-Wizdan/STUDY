/**
 * Phase 1 integration: one authoritative session state drives every guard.
 *
 * Feature 2 owns domain enforcement through declarativeNetRequest. Feature 4
 * owns YouTube access decisions with verified course evidence. Feature 5 owns
 * intentional exceptions. Feature 6 owns the intervention page. Feature 3 owns
 * visual cleanup in the YouTube document. Nothing here persists a blocklist
 * twice or invents a second session state.
 */
import { createDomainGuard, type DomainBlockContext } from '../blocking/browser'
import { evaluateDomain } from '../blocking'
import { evaluateYouTube, parseYouTube } from '../youtube-policy'
import { CourseMembership } from '../youtube-policy/courses'
import { createUnlockController, type Target, type UnlockView as ControllerView } from '../unlock'
import { createLaterList, createReturnAdapter } from '../intervention/adapters'
import { defaultClean, protecting, type BlockContext, type BlockReason, type FocusState, type PageMessage, type Update } from './contract'

export type Tab = { id?: number; windowId: number; url?: string; pendingUrl?: string }
type Listener<T extends (...args: never[]) => void> = { addListener(fn: T): void; removeListener(fn: T): void }
type Storage = {
  get(key: string): Promise<Record<string, unknown>>
  set(values: Record<string, unknown>): Promise<void>
  remove(key: string | string[]): Promise<void>
  getKeys?(): Promise<string[]>
}
type Port = {
  name: string
  sender?: { id?: string; url?: string; frameId?: number; tab?: Tab }
  postMessage(value: unknown): void
  onMessage: Listener<(value: unknown) => void>
  onDisconnect: Listener<() => void>
  disconnect(): void
}
export type ExtensionChrome = {
  runtime: { id: string; getURL(path: string): string; onConnect: Listener<(port: Port) => void> }
  storage: { local: Storage; session: Storage }
  alarms: {
    create(name: string, info: { when: number } | { periodInMinutes: number }): Promise<void>
    clear(name: string): Promise<boolean>
    onAlarm: Listener<(alarm: { name: string }) => void>
  }
  tabs: {
    query(filter: object): Promise<Tab[]>
    get(id: number): Promise<Tab | undefined>
    update(id: number, changes: object): Promise<unknown>
    create(options: object): Promise<Tab>
    onUpdated: Listener<(id: number, change: { url?: string; status?: string }, tab: Tab) => void>
    onRemoved: Listener<(id: number) => void>
  }
  windows: { update(id: number, changes: object): Promise<unknown> }
  declarativeNetRequest: { updateSessionRules(change: object): Promise<void> }
  webRequest: { onBeforeRedirect: Listener<(event: { tabId: number; url: string; redirectUrl: string }) => void> }
}

export type InterventionView = {
  context: BlockContext | null
  state: FocusState
  connected: boolean
  resource: 'lecture' | 'study' | 'missing'
  elapsedMs?: number
}
export type InterventionUnlockView =
  | { kind: 'gentle' | 'reason' | 'confirm' | 'deep' | 'emergency' }
  | { kind: 'countdown'; seconds: number }

export type RuntimeOptions = {
  chrome: ExtensionChrome
  openDesktop(): void
  exitProtection(sessionId: string): Promise<boolean>
  onFailure?(error: unknown): void
}

const contextPrefix = 'studyline.context.'
const unlockAlarm = 'studyline.unlock.expiry'
const interventionPath = 'intervention.html'
const idleState: FocusState = {
  version: 1, sessionId: null, revision: 0, active: false, phase: 'idle',
  subject: '', task: '', endsAt: null, protection: 'gentle', blockedDomains: [],
  approvedVideoIds: [], approvedPlaylistIds: [], youtubeStudyMode: false
}

function youtube(url: string) {
  const parsed = parseYouTube(url)
  return parsed.kind !== 'external' && parsed.kind !== 'invalid'
}
function target(context: BlockContext): Target {
  return {
    sessionId: context.sessionId, tabId: context.tabId,
    url: context.url, reason: context.reason
  }
}
function mapView(view: ControllerView, emergency = false): InterventionUnlockView | null {
  if (view.status === 'temporarily-allowed') return null
  if (view.status === 'waiting') return { kind: 'countdown', seconds: Math.ceil(view.remainingMs / 1000) }
  if (view.status === 'awaiting-reason') return { kind: 'reason' }
  if (emergency) return { kind: 'emergency' }
  if (view.level === 'deep') return { kind: 'deep' }
  if (view.level === 'gentle') return { kind: 'gentle' }
  return { kind: 'confirm' }
}

export function createRuntime(options: RuntimeOptions) {
  const { chrome } = options
  const pages = new Set<Port>()
  const intervention = new Map<number, Port>()
  const contexts = new Map<number, BlockContext>()
  const membership = new CourseMembership()
  const later = new Map<string, ReturnType<typeof createLaterList>>()
  const controller = createUnlockController({
    storage: chrome.storage.session,
    state: () => current?.state ?? null,
    async schedule(when) {
      if (when === null) await chrome.alarms.clear(unlockAlarm)
      else await chrome.alarms.create(unlockAlarm, { when })
    },
    recheck: async tabId => { await recheck(tabId) },
    exitProtection: options.exitProtection
  })
  const guard = createDomainGuard(
    chrome as unknown as Parameters<typeof createDomainGuard>[0],
    interventionPath,
    Promise.resolve({ sessionId: null, active: false, phase: 'idle' as const, blockedDomains: [] }),
    () => options.onFailure?.(new Error('Could not update browser blocking rules'))
  )
  const modules = {
    evaluateYouTube,
    onBlock(context: BlockContext) { void block(context) }
  }
  let current: Update | null = null
  let overrides: PageMessage['overrides'] = []
  let resource: { url: string; tabId?: number } | null = null
  let studyStart = 0
  let queue = Promise.resolve()
  let disposed = false

  function enqueue<T>(work: () => Promise<T>) {
    const result = queue.then(work)
    queue = result.then(() => {}, error => options.onFailure?.(error))
    return result
  }
  function pageMessage(): PageMessage {
    return {
      update: current,
      clean: current?.clean ?? defaultClean,
      evidence: membership.evidence(),
      overrides: overrides.map(item => ({ ...item }))
    }
  }
  function broadcast() {
    const message = pageMessage()
    for (const port of pages) port.postMessage(message)
  }
  function approves(url: string, state: FocusState) {
    if (evaluateDomain(url, state).action === 'block') return false
    return !youtube(url) || evaluateYouTube(url, state, membership.evidence()).action === 'allow'
  }
  function resourceKind(): InterventionView['resource'] {
    if (!resource || !current || !approves(resource.url, current.state)) return 'missing'
    return youtube(resource.url) ? 'lecture' : 'study'
  }
  async function remember(context: BlockContext) {
    const previous = contexts.get(context.tabId)
    if (previous && previous.url === context.url && previous.reason === context.reason) return false
    contexts.set(context.tabId, context)
    await chrome.storage.session.set({ [contextPrefix + context.tabId]: context })
    return true
  }
  async function forget(tabId: number) {
    if (!contexts.delete(tabId)) return
    await chrome.storage.session.remove(contextPrefix + tabId)
  }
  async function resolveContext(tabId: number): Promise<BlockContext | null> {
    const saved = await guard.getContext(tabId)
    if (saved) return saved
    const live = contexts.get(tabId)
    if (!live || !current || live.sessionId !== current.state.sessionId) return null
    const tab = await chrome.tabs.get(tabId).catch(() => undefined)
    if (!tab || tab.url !== interventionUrl()) return null
    return live
  }
  function interventionUrl() {
    return chrome.runtime.getURL(interventionPath) + '#study'
  }
  async function block(context: BlockContext) {
    if (!current || !protecting(current.state) || context.sessionId !== current.state.sessionId) return
    if (!await remember(context)) return
    const tab = await chrome.tabs.get(context.tabId).catch(() => undefined)
    if (tab?.url === context.url) await chrome.tabs.update(context.tabId, { url: interventionUrl() })
    await pushViews()
  }
  async function navigate(tabId: number, url: string) {
    const value = current
    if (!value || !/^https?:\/\//i.test(url) || !protecting(value.state) || !value.state.youtubeStudyMode) return
    const state = value.state
    // Feature 2 owns these destinations; do not create a second block record.
    if (evaluateDomain(url, state).action === 'block') return
    const evidence = membership.evidence()
    const decision = modules.evaluateYouTube(url, state, evidence)
    if (decision.action === 'allow') {
      const parsed = URL.parse(url)
      if (parseYouTube(url).kind === 'video' || (parsed && /\.pdf$/i.test(parsed.pathname))) {
        resource = { url, tabId }
      }
      return
    }
    const context: BlockContext = {
      sessionId: state.sessionId!, tabId, url, reason: decision.reason, createdAt: Date.now()
    }
    if (await controller.hasException(target(context))) return
    await block(context)
  }
  async function recheck(tabId: number) {
    const tab = await chrome.tabs.get(tabId).catch(() => undefined)
    if (!tab?.url || tab.url.startsWith(chrome.runtime.getURL(interventionPath))) return
    // Domain rules are enforced by Feature 2's guard. Only YouTube needs a
    // document-level decision here, avoiding two redirects for one navigation.
    if (youtube(tab.url)) await navigate(tabId, tab.url)
  }
  async function refreshGrants() {
    const allowed: PageMessage['overrides'] = []
    for (const context of contexts.values()) {
      if (current && context.sessionId === current.state.sessionId && await controller.hasException(target(context))) {
        allowed.push({ tabId: context.tabId, url: context.url, reason: context.reason })
      }
    }
    overrides = allowed
    broadcast()
  }
  async function pushViews() {
    for (const [tabId, port] of intervention) port.postMessage(await view(tabId))
  }
  async function view(tabId: number): Promise<InterventionView> {
    const context = await resolveContext(tabId)
    const state = current?.state ?? idleState
    return {
      context,
      state,
      connected: !!current,
      resource: resourceKind(),
      elapsedMs: studyStart ? Date.now() - studyStart : undefined
    }
  }
  async function sweep() {
    const tabs = await chrome.tabs.query({})
    for (const tab of tabs) if (tab.id !== undefined && tab.url) await navigate(tab.id, tab.url)
  }
  async function replaceCourse(senderUrl: string, playlist: string, ids: string[]) {
    if (!current || !membership.replace(current.state, senderUrl, playlist, ids)) return
    broadcast()
    const tabs = await chrome.tabs.query({})
    for (const open of tabs) if (open.id !== undefined && open.url) await navigate(open.id, open.url)
  }
  async function report(tabId: number, url: string, reason: BlockReason) {
    if (!current || !protecting(current.state)) return
    if (await controller.hasException({
      sessionId: current.state.sessionId!, tabId, url, reason
    })) return
    await block({ sessionId: current.state.sessionId!, tabId, url, reason, createdAt: Date.now() })
  }
  async function unlockAction(tabId: number, message: { action: string; reason?: string }) {
    const context = await resolveContext(tabId)
    if (!context || !current) return
    const state = current.state
    let result: ControllerView | undefined
    let emergency = false
    switch (message.action) {
      case 'read': result = await controller.read(target(context)); break
      case 'start': result = await controller.start(target(context), state.protection); break
      case 'cancel': result = await controller.cancel(target(context)); break
      case 'submit': result = await controller.submitReason(target(context), message.reason ?? ''); break
      case 'deep-confirm': emergency = true; result = await controller.read(target(context)); break
      case 'emergency': {
        const ok = await controller.emergencyExit(target(context), 'end-protection')
        emergency = !ok
        result = await controller.read(target(context))
        break
      }
    }
    if (!result) return
    if (context.reason === 'blocked-domain' && result.status === 'temporarily-allowed') {
      // Feature 2 enforces the grant with a higher-priority session rule.
      await guard.allowTemporary(context as DomainBlockContext, Date.now() + result.remainingMs)
      await forget(tabId)
    } else if (result.status === 'temporarily-allowed') {
      await chrome.tabs.update(tabId, { url: context.url })
    }
    for (const port of intervention.values()) port.postMessage({ type: 'unlock', view: mapView(result, emergency) })
    await refreshGrants()
    await pushViews()
  }

  async function update(value: Update | null) {
    return enqueue(async () => {
      if (disposed) return
      const previous = current
      current = value
      if (!value) {
        contexts.clear()
        resource = null
        studyStart = 0
        overrides = []
        later.clear()
        await controller.revoke()
        await controller.endSession()
        await guard.update({ sessionId: null, active: false, phase: 'idle', blockedDomains: [] })
        broadcast()
        await pushViews()
        return
      }
      membership.update(value.state)
      const began = protecting(value.state) && (!previous || !protecting(previous.state) ||
        previous.state.sessionId !== value.state.sessionId)
      if (began) studyStart = Date.now()
      if (previous?.state.sessionId !== value.state.sessionId) {
        contexts.clear()
        resource = null
        studyStart = began ? studyStart : 0
        overrides = []
        later.clear()
        await controller.endSession()
        await controller.revoke()
      }
      await guard.update(value.state)
      await controller.reconcile()
      await refreshGrants()
      broadcast()
      await pushViews()
      if (protecting(value.state) && (!previous || !protecting(previous.state) ||
        previous.state.sessionId !== value.state.sessionId)) await sweep()
    })
  }

  function connect(port: Port) {
    const sender = port.sender
    if (port.name === 'study-page') {
      if (sender?.id !== chrome.runtime.id || sender.frameId !== 0 || !sender.tab ||
        !sender.url?.startsWith('https://')) return port.disconnect()
      pages.add(port)
      port.postMessage(pageMessage())
      port.onMessage.addListener(value => {
        const message = value as { kind?: string; playlist?: string; ids?: string[]; url?: string; reason?: BlockReason }
        const tabId = sender.tab!.id
        if (tabId === undefined) return
        if (message.kind === 'course' && typeof message.playlist === 'string' && Array.isArray(message.ids) &&
          sender.url) {
          void enqueue(() => replaceCourse(sender.url!, message.playlist!, message.ids!.filter(
            (id): id is string => typeof id === 'string')))
        }
        if (message.kind === 'decision' && typeof message.url === 'string' && message.reason) {
          void enqueue(() => report(tabId, message.url!, message.reason!))
        }
        if (message.kind === 'return') {
          void enqueue(async () => {
            if (!current || !resource || !approves(resource.url, current.state)) return
            const tabs = await chrome.tabs.query({})
            const match = tabs.find(tab => tab.id !== tabId && tab.url === resource!.url)
            if (match?.id !== undefined) {
              await chrome.tabs.update(match.id, { active: true })
              await chrome.windows.update(match.windowId, { focused: true })
            } else await chrome.tabs.create({ url: resource.url, active: true })
          })
        }
      })
      port.onDisconnect.addListener(() => pages.delete(port))
      return
    }
    // Popup and other core-owned ports are handled by the worker bootstrap.
    if (port.name !== 'intervention') return
    const tabId = sender?.tab?.id
    if (sender?.id !== chrome.runtime.id || sender.frameId !== 0 || tabId === undefined ||
      sender.url !== interventionUrl()) return port.disconnect()
    intervention.set(tabId, port)
    void view(tabId).then(message => port.postMessage(message))
    port.onMessage.addListener(value => {
      const message = value as { type?: string; reason?: string; action?: string }
      void enqueue(async () => {
        const context = await resolveContext(tabId)
        if (!context) return
        if (message.type === 'return') {
          const adapter = createReturnAdapter({ tabId, url: context.url }, {
            tabs: chrome.tabs as unknown as Parameters<typeof createReturnAdapter>[1]['tabs'],
            windows: chrome.windows,
            resource: () => resource,
            approved: url => !!current && approves(url, current.state),
            focusStudyline: async () => { options.openDesktop() }
          })
          await adapter()
        }
        if (message.type === 'save') {
          const session = later.get(context.sessionId) ?? createLaterList()
          later.set(context.sessionId, session)
          await session.save(context.url)
        }
        if (message.type === 'unlock' && message.action) {
          await unlockAction(tabId, { action: message.action, reason: message.reason })
        }
      })
    })
    port.onDisconnect.addListener(() => intervention.delete(tabId))
  }

  const onUpdated: Parameters<ExtensionChrome['tabs']['onUpdated']['addListener']>[0] =
    (tabId, change) => { if (change.url) void enqueue(() => navigate(tabId, change.url!)) }
  const onRemoved: Parameters<ExtensionChrome['tabs']['onRemoved']['addListener']>[0] = tabId => {
    void enqueue(async () => {
      await forget(tabId)
      await controller.revoke(tabId)
      await refreshGrants()
      await pushViews()
    })
  }
  const onAlarm: Parameters<ExtensionChrome['alarms']['onAlarm']['addListener']>[0] = alarm => {
    if (alarm.name !== unlockAlarm) return
    void enqueue(async () => {
      await controller.reconcile()
      await refreshGrants()
      const tabs = await chrome.tabs.query({})
      for (const tab of tabs) if (tab.id !== undefined) await recheck(tab.id)
      await pushViews()
    })
  }
// The worker bootstrap owns runtime.onConnect and forwards owned ports here.
  chrome.tabs.onUpdated.addListener(onUpdated)
  chrome.tabs.onRemoved.addListener(onRemoved)
  chrome.alarms.onAlarm.addListener(onAlarm)

  return {
    modules,
    ready: guard.ready,
    connect,
    update,
    navigate,
    view,
    dispose(): Promise<void> {
      if (disposed) return Promise.resolve()
      disposed = true
      chrome.tabs.onUpdated.removeListener(onUpdated)
      chrome.tabs.onRemoved.removeListener(onRemoved)
      chrome.alarms.onAlarm.removeListener(onAlarm)
      pages.forEach(port => port.disconnect())
      intervention.forEach(port => port.disconnect())
      pages.clear()
      intervention.clear()
      return enqueue(() => guard.dispose())
    }
  }
}

export type FocusRuntime = ReturnType<typeof createRuntime>

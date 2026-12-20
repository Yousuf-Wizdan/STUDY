import { z } from 'zod'

export { mountUnlock } from './ui'

type Level = 'gentle' | 'strict' | 'deep'
type Session = {
  sessionId: string | null
  active: boolean
  phase: 'idle' | 'study' | 'paused' | 'break'
  protection?: Level
  endsAt: number | null
}
export type Target = {
  sessionId: string
  tabId: number
  url: string
  reason: 'blocked-domain' | 'youtube-unapproved' | 'youtube-shorts' | 'youtube-live' | 'youtube-feed'
}

export type UnlockView = {
  status: 'blocked' | 'waiting' | 'awaiting-reason' | 'temporarily-allowed' | 'expired' | 'cancelled'
  level: Level
  available: boolean
  remainingMs: number
}

type Dependencies = {
  now?: () => number
  // Return null on disconnect. Supply only current, trusted desktop snapshots.
  state(): Session | null
  storage: {
    get(key: string): Promise<Record<string, unknown>>
    set(data: Record<string, unknown>): Promise<void>
    remove(key: string): Promise<void>
  }
  schedule(deadline: number | null): Promise<void>
  recheck(tabId: number): Promise<void>
  exitProtection(sessionId: string): Promise<boolean>
}

const key = 'studyline.unlock.v1'
const wait = 30_000
const duration = 300_000
const timestamp = z.number().int().nonnegative()
const ledger = z.object({
  session: z.string().min(1),
  level: z.enum(['strict', 'gentle']),
  entries: z.array(z.object({
    tab: timestamp,
    scope: z.string().min(1),
    kind: z.enum(['wait', 'grant', 'cancelled', 'expired']),
    start: timestamp,
    deadline: timestamp
  }))
})
type Entry = z.infer<typeof ledger>['entries'][number]

function destination(target: Target) {
  const url = URL.parse(target.url)
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null
  const host = url.hostname.replace(/\.$/, '')
  const youtube = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(host)
  if (!youtube) return target.reason === 'blocked-domain' ? url.origin : null

  const path = url.pathname
  const ids = url.searchParams.getAll('v')
  const match = host.endsWith('youtu.be') ? /^\/([^/]+)\/?$/.exec(path)
    : /^\/(?:live|shorts|embed|v)\/([^/]+)\/?$/.exec(path)
  const id = match?.[1] ?? (path === '/watch' && ids.length === 1 ? ids[0] : '')
  if (/^[\w-]{11}$/.test(id) && (!match || ids.length === 0)) return 'video:' + id
  // A feed override must never become a site-wide video exception.
  if (target.reason === 'youtube-feed' || target.reason === 'blocked-domain') return 'page:' + url.href
  return null
}

type Request = {
  action: 'read' | 'start' | 'cancel' | 'submit' | 'revoke' | 'end'
  target?: Target
  reason?: string
  tab?: number
  expectedLevel?: Level
}

function activeSession(state: Session | null, time: number) {
  if (!state?.active || state.phase !== 'study' || !state.sessionId) return null
  if (state.endsAt !== null && (!Number.isSafeInteger(state.endsAt) || state.endsAt <= time)) return null
  return state.sessionId
}

function transition(request: Request, current: Entry | undefined, scope: string, level: Level, time: number) {
  const { action, target, reason, expectedLevel } = request
  const entry = current?.scope === scope ? current : undefined
  if (!target || entry?.kind === 'grant') return entry
  const record = (kind: Entry['kind']): Entry => ({
    tab: target.tabId, scope, kind, start: time, deadline: time + (kind === 'grant' ? duration : wait)
  })
  if (action === 'cancel') return record('cancelled')
  if (action === 'start' && (!expectedLevel || level === expectedLevel) && entry?.kind !== 'wait') {
    return record(level === 'gentle' ? 'grant' : 'wait')
  }
  if (action === 'submit' && level === 'strict' && entry?.kind === 'wait' && time >= entry.deadline &&
    typeof reason === 'string' && reason.trim() && reason.length <= 160) return record('grant')
  return entry
}

// One writer in the extension worker. Serialize read/modify/write across tabs.
export function createUnlockController(deps: Dependencies) {
  const now = deps.now ?? Date.now
  let queue = Promise.resolve()
  function run(request: Request) {
    const { action, target, tab } = request
    const task = queue.then(async () => {
      const raw = (await deps.storage.get(key))[key]
      const parsed = ledger.safeParse(raw)
      const saved = parsed.success ? parsed.data : undefined
      const state = deps.state()
      const time = timestamp.parse(now())
      const level = state?.protection ?? 'strict'
      const session = activeSession(state, time)
      const valid = session && session === saved?.session && level === saved.level && action !== 'end'
      const entries = new Map<number, Entry>()
      const recheck = new Set<number>()
      const old = saved?.entries ?? []
      for (const item of old) {
        const grant = item.kind === 'grant'
        const lifetime = grant || item.kind === 'expired' ? duration : wait
        if (!valid || item.start > time || item.deadline !== item.start + lifetime
          || (action === 'revoke' && (tab === undefined || tab === item.tab))) {
          if (grant) recheck.add(item.tab)
          continue
        }
        if (grant && time >= item.deadline) {
          recheck.add(item.tab)
          entries.set(item.tab, { ...item, kind: 'expired' })
        } else entries.set(item.tab, item)
      }

      let status: UnlockView['status'] = 'blocked'
      let remainingMs = 0
      const scope = target && target.sessionId === session && Number.isSafeInteger(target.tabId)
        && target.tabId >= 0 && destination(target)
      if (target && scope && (level === 'strict' || level === 'gentle')) {
        const id = target.tabId
        const current = entries.get(id)
        const entry = transition(request, current, scope, level, time)
        if (entry) {
          if (current?.kind === 'grant' && current !== entry) recheck.add(id)
          entries.set(id, entry)
          if (entry.kind === 'wait' || entry.kind === 'grant') {
            remainingMs = Math.min(entry.deadline, state?.endsAt ?? Infinity) - time
            status = entry.kind === 'grant' ? 'temporarily-allowed' : time < entry.deadline ? 'waiting' : 'awaiting-reason'
            if (status === 'awaiting-reason') remainingMs = 0
          } else status = entry.kind
        }
      }

      const list = [...entries.values()]
      const next = list.length ? { session, level, entries: list } : undefined
      // Storage may reorder object keys. Compare schema-normalized snapshots so
      // countdown reads never write back or move the wake-up alarm.
      const changed = (raw !== undefined && !saved) || JSON.stringify(saved) !== JSON.stringify(next)
      if (changed || !target) {
        const deadlines = list.filter(e => e.kind === 'grant').map(e => e.deadline)
        if (list.length && state?.endsAt != null) deadlines.push(state.endsAt)
        // Arm before publishing access. A failed alarm must not create a grant.
        if (deadlines.length) await deps.schedule(Math.min(...deadlines))
        if (changed) {
          if (next) await deps.storage.set({ [key]: next })
          else await deps.storage.remove(key)
        }
        if (!deadlines.length) await deps.schedule(null)
      }
      // Re-evaluation may call back into this controller. Never await it inside the queue.
      const view: UnlockView = { status, level, remainingMs, available: !!scope }
      return { view, recheck, deadline: time + remainingMs }
    })
    queue = task.then(() => {}, () => {})
    return task.then(async ({ view, recheck, deadline }) => {
      await Promise.all([...recheck].map(id => deps.recheck(id)))
      if (view.status === 'temporarily-allowed') {
        const latest = deps.state()
        const time = now()
        if (time >= deadline || activeSession(latest, time) !== target?.sessionId ||
          (latest?.protection ?? 'strict') !== view.level) {
          return { ...view, status: 'blocked' as const, remainingMs: 0 }
        }
      }
      return view
    })
  }

  async function hasException(target: Target) {
    try {
      return (await run({ action: 'read', target })).status === 'temporarily-allowed'
    } catch {
      return false
    }
  }

  return {
    start: (target: Target, expectedLevel?: Level) => run({ action: 'start', target, expectedLevel }),
    read: (target: Target) => run({ action: 'read', target }),
    cancel: (target: Target) => run({ action: 'cancel', target }),
    submitReason: (target: Target, reason: string) => run({ action: 'submit', target, reason }),
    hasException,
    allowsDomain: async (target: Target) => target.reason === 'blocked-domain' && hasException(target),
    allowsVideo: async (target: Target, videoId: string) =>
      destination(target) === 'video:' + videoId && hasException(target),
    revoke: (tabId?: number) => run({ action: 'revoke', tab: tabId }),
    reconcile: () => run({ action: 'read' }),
    endSession: () => run({ action: 'end' }),
    // Desktop acknowledgement is independent of storage health. No local bypass.
    async emergencyExit(target: Target, confirmation: 'end-protection') {
      const state = deps.state()
      if (confirmation !== 'end-protection' || state?.protection !== 'deep' ||
        activeSession(state, now()) !== target.sessionId) return false
      return deps.exitProtection(target.sessionId)
    }
  }
}

export type UnlockController = ReturnType<typeof createUnlockController>

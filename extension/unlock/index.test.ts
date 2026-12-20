import { expect, test, vi } from 'vitest'
import { createUnlockController, type Target } from './index'

const kick: Target = { sessionId: 'one', tabId: 7, url: 'https://kick.com/stream', reason: 'blocked-domain' }
const other = { ...kick, tabId: 8 }

function setup(protection?: 'gentle' | 'strict' | 'deep') {
  let clock = 1_800_000_000_000
  const state = {
    active: true, sessionId: 'one', protection, endsAt: null as number | null,
    phase: 'study' as 'study' | 'paused' | 'break' | 'idle'
  }
  const data: Record<string, unknown> = {}
  const deps = {
    now: () => clock,
    storage: {
      get: vi.fn(async () => structuredClone(data)),
      set: vi.fn(async (update: Record<string, unknown>) => { Object.assign(data, structuredClone(update)) }),
      remove: vi.fn(async (key: string) => { delete data[key] })
    },
    state: vi.fn((): typeof state | null => state),
    schedule: vi.fn(async () => {}),
    recheck: vi.fn(async () => {}),
    exitProtection: vi.fn(async () => { state.active = false; return true })
  }
  const wake = () => createUnlockController(deps)
  return { c: wake(), wake, deps, data, state, tick: (ms: number) => { clock += ms } }
}

test('Strict is the default. Reload, remount and repeated starts neither skip nor reset the wait', async () => {
  const { c, wake, tick, data, deps } = setup()
  expect(await c.read(kick)).toMatchObject({ status: 'blocked', level: 'strict' })
  expect(await c.start(kick)).toMatchObject({ status: 'waiting', remainingMs: 30000 })
  tick(29999)
  const fresh = wake()
  expect((await fresh.start(kick)).remainingMs).toBe(1)
  expect((await fresh.submitReason(kick, 'early')).status).toBe('waiting')
  expect(deps.storage.set).toHaveBeenCalledTimes(1)
  tick(1)
  for (const reason of ['', '  ', 'a'.repeat(161)]) {
    expect((await fresh.submitReason(kick, reason)).status).toBe('awaiting-reason')
  }
  expect((await fresh.submitReason(kick, 'private note')).remainingMs).toBe(300000)
  expect(JSON.stringify(data)).not.toContain('private note')
  tick(299999)
  expect((await fresh.start(kick)).remainingMs).toBe(1)
  tick(1)
  await wake().reconcile()
  expect(deps.recheck).toHaveBeenCalledWith(7)
  expect((await fresh.read(kick)).status).toBe('expired')
  expect(await fresh.hasException(kick)).toBe(false)
  expect((await fresh.start(kick)).remainingMs).toBe(30000)
})

test.each([100, 30000])('cancel at %i ms requires a fresh request', async ms => {
  const { c, tick } = setup()
  await c.start(kick)
  tick(ms)
  expect((await c.cancel(kick)).status).toBe('cancelled')
  expect((await c.submitReason(kick,'late')).status).toBe('cancelled')
  expect((await c.start(kick)).remainingMs).toBe(30000)
})

test('Gentle is immediate, scoped to an exact origin and tab', async () => {
  const { c } = setup('gentle')
  expect((await c.start(kick)).status).toBe('temporarily-allowed')
  expect(await c.allowsDomain({ ...kick, url: 'https://kick.com/other' })).toBe(true)
  expect(await c.allowsDomain(other)).toBe(false)
  for (const url of ['http://kick.com', 'https://kick.com.evil.test', 'https://kick.com:99',
    'https://x.kick.com', 'https://user@kick.com', 'file:///kick.com', 'broken']) {
    expect(await c.allowsDomain({ ...kick, url })).toBe(false)
  }
})

test('individual video exceptions survive canonical redirects but never follow a playlist', async () => {
  const { c } = setup('gentle')
  const id = 'abcdefghijk'
  const video: Target = { ...kick, url: 'https://youtu.be/' + id, reason: 'youtube-unapproved' }
  await c.start(video)
  const watch = { ...video, url: 'https://www.youtube.com/watch?v=' + id + '&list=playlist' }
  expect(await c.allowsVideo(watch, id)).toBe(true)
  expect(await c.allowsVideo(watch, 'ABCDEFGHIJK')).toBe(false)
  for (const url of ['https://youtube.com/watch?v=ABCDEFGHIJK&list=playlist', watch.url + '&v=ABCDEFGHIJK',
    'https://youtube.com/', 'https://notyoutube.com/watch?v=' + id]) {
    expect(await c.hasException({ ...video, url })).toBe(false)
  }
  await c.start({ ...kick, url: 'https://youtube.com/' })
  expect(await c.hasException(watch)).toBe(false)
})

test('concurrent tabs serialize, alarms follow the earliest grant and revoke restores enforcement', async () => {
  const { c, deps, tick, data } = setup('gentle')
  await Promise.all([c.start(kick), c.start(other)])
  expect(await c.hasException(kick)).toBe(true)
  expect(await c.hasException(other)).toBe(true)
  await c.revoke(7)
  tick(200)
  await c.start(kick)
  expect(deps.schedule).toHaveBeenLastCalledWith(deps.now() + 299800)
  tick(299800)
  await c.reconcile()
  expect(deps.schedule).toHaveBeenLastCalledWith(deps.now() + 200)
  expect(await c.hasException(other)).toBe(false)
  await c.revoke()
  expect(data).toEqual({})
  expect(deps.schedule).toHaveBeenLastCalledWith(null)
})

test.each(['paused', 'idle', 'break'] as const)('%s clears pending requests', async phase => {
  const { c, state, data, tick } = setup()
  await c.start(kick)
  state.phase = phase
  await c.reconcile()
  expect(data).toEqual({})
  tick(30000)
  state.phase = 'study'
  expect((await c.submitReason(kick,'stale')).status).toBe('blocked')
})

test('disconnect, session switch, browser restart and level change invalidate access', async () => {
  const { c, deps, state, data } = setup('gentle')
  await c.start(kick)
  expect(await setup('gentle').c.hasException(kick)).toBe(false)
  deps.state.mockReturnValueOnce(null)
  expect(await c.hasException(kick)).toBe(false)
  expect(data).toEqual({})
  await c.start(kick)
  state.sessionId = 'two'
  expect(await c.hasException({ ...kick, sessionId: 'two' })).toBe(false)
  expect((await c.start(kick)).status).toBe('blocked')
  state.sessionId = 'one'
  await c.start(kick)
  state.protection = 'strict'
  expect(await c.hasException(kick)).toBe(false)
  state.protection = 'gentle'
  expect((await c.start(kick, 'strict')).status).toBe('blocked')
  state.active = false
  expect((await c.start(kick)).status).toBe('blocked')
})

test('session deadline and explicit termination remove all data, including outstanding waits', async () => {
  const { c, state, data, tick, deps } = setup()
  state.endsAt = deps.now() + 1000
  await c.start(kick)
  tick(1000)
  await c.reconcile()
  expect(data).toEqual({})
  state.endsAt = null
  await c.start(other)
  await c.endSession()
  expect(data).toEqual({})
  expect(deps.schedule).toHaveBeenLastCalledWith(null)
})

test('Deep requires explicit confirmation and desktop acknowledgement, never a temporary grant', async () => {
  const { c, deps, state, data } = setup('deep')
  expect((await c.start(kick)).status).toBe('blocked')
  expect((await c.submitReason(kick,'reason')).status).toBe('blocked')
  expect(deps.exitProtection).not.toHaveBeenCalled()
  deps.exitProtection.mockResolvedValueOnce(false)
  expect(await c.emergencyExit(kick, 'end-protection')).toBe(false)
  expect(state.active).toBe(true)
  expect(await c.emergencyExit(kick, 'end-protection')).toBe(true)
  expect(state.active).toBe(false)
  expect(data).toEqual({})
})

test('corrupt entries, clock rollback, failed alarms and unavailable storage fail closed', async () => {
  const { c, deps, tick, data } = setup('gentle')
  deps.schedule.mockRejectedValueOnce(new Error('alarm'))
  await expect(c.start(kick)).rejects.toThrow()
  expect(data).toEqual({})
  await c.start(kick)
  deps.storage.get.mockRejectedValueOnce(new Error('storage'))
  expect(await c.hasException(kick)).toBe(false)
  tick(-1)
  expect(await c.hasException(kick)).toBe(false)
  await c.start(kick)
  const saved = Object.values(data)[0] as { entries: { deadline: number }[] }
  saved.entries[0].deadline++
  expect(await c.hasException(kick)).toBe(false)
})

test('waking while access is active rearms the original deadline without rewriting storage', async () => {
  const { c, deps, tick, wake } = setup('gentle')
  await c.start(kick)
  tick(5000)
  await wake().reconcile()
  expect(deps.schedule).toHaveBeenLastCalledWith(deps.now() + 295000)
  expect(deps.storage.set).toHaveBeenCalledTimes(1)
})

test('navigation to a new destination replaces a pending request without inheriting time', async () => {
  const { c, tick } = setup()
  await c.start(kick)
  tick(30000)
  const next = { ...kick, url: 'https://example.org' }
  expect((await c.submitReason(next, 'different site')).status).toBe('blocked')
  expect((await c.start(next)).remainingMs).toBe(30000)
  expect((await c.read(kick)).status).toBe('blocked')
})

test('a delayed grant cannot authorize a tab after a desktop change during storage I/O', async () => {
  const { c, deps, state } = setup('gentle')
  deps.storage.set.mockImplementationOnce(async () => { state.protection = 'deep' })
  expect((await c.start(kick)).status).toBe('blocked')
  expect(await c.hasException(kick)).toBe(false)
})

test('Deep exit remains independent of storage and rejects stale session IDs', async () => {
  const { c, deps } = setup('deep')
  deps.storage.get.mockRejectedValue(new Error('unavailable'))
  expect(await c.emergencyExit({ ...kick, sessionId: 'old' }, 'end-protection')).toBe(false)
  expect(await c.emergencyExit(kick, 'end-protection')).toBe(true)
  expect(deps.exitProtection).toHaveBeenCalledTimes(1)
})

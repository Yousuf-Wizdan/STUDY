import { expect, it } from 'vitest'
import { evaluateDomain, normalizeDomain, normalizeDomains, suggestedDomains } from '../index'
import { createBlockedSitesStore } from '../settings-store'

const state = { active: true, phase: 'study' as const, blockedDomains: ['KICK.com.', 'bücher.de'] }

it.each(['kick.com', 'www.kick.com', 'kick.com/streamer', 'https://KICK.COM.:443/',
  'http://sub.kick.com:8080', 'https://user@kick.com', 'https://BÜCHER.de',
  'https://m.xn--bcher-kva.de./path'])('blocks %s', url => {
  expect(evaluateDomain(url, state)).toEqual({ action: 'block', reason: 'blocked-domain' })
})

it.each(['https://example.com/?q=kick.com', 'https://notkick.com', 'mykick.com',
  'https://kick.com.evil.test', 'https://kick.com@example.org', 'file:///kick.com/lesson.pdf',
  'chrome-extension://kick.com/', 'https://youtube.com', 'about:blank', 'not a URL'])('allows %s', url => {
  expect(evaluateDomain(url, state)).toEqual({ action: 'allow' })
})

it('only protects active study', () => {
  for (const phase of ['break', 'idle', 'paused'] as const) {
    expect(evaluateDomain('https://kick.com', { ...state, phase }).action).toBe('allow')
  }
  expect(evaluateDomain('https://kick.com', { ...state, active: false }).action).toBe('allow')
})

it('accepts domain names only and deduplicates IDNs and case variants', () => {
  expect(normalizeDomains([' Bücher.DE ', 'xn--bcher-kva.de.', 'kick。com', 'Kick.com'])).toEqual(['xn--bcher-kva.de', 'kick.com'])
  for (const bad of ['', '.', '.kick.com', 'kick.com..', '*.com', 'https://kick.com', 'a@kick.com',
    'kick.com?', 'kick.com#', 'a b.org', 'kick.com\0', 'a..com', 'a-.org', '-a.org', 'a_b.org', 'kick.com/',
    'kick.com:443', '%61.com', '127.1', 'localhost', 'a'.repeat(64) + '.com']) {
    expect(normalizeDomain(bad), bad).toBeNull()
  }
})

it('uses local defaults once and preserves a deliberately empty list', async () => {
  const values = {}
  const store = createBlockedSitesStore({ get: async () => values, set: async patch => { Object.assign(values, patch) } })
  expect(await store.load()).toEqual(suggestedDomains)
  expect(await store.load()).not.toContain('youtube.com')
  await store.save(['KICK.COM', 'kick.com.', 'https://site.test/?private'])
  expect(await store.load()).toEqual(['kick.com'])
  await store.save([])
  expect(await store.load()).toEqual([])
})

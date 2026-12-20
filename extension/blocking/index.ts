export const suggestedDomains = [
  'kick.com', 'twitch.tv', 'instagram.com', 'reddit.com',
  'facebook.com', 'x.com', 'tiktok.com', 'netflix.com'
] as const

export type DomainState = {
  active: boolean
  phase: 'idle' | 'study' | 'paused' | 'break'
  blockedDomains: string[]
}

type DomainDecision = { action: 'allow' } | { action: 'block'; reason: 'blocked-domain' }

export function normalizeDomain(input: string): string | null {
  const value = input.trim()
  if (!value || /[\p{Cc}\s/:?#@%\\]/u.test(value)) return null
  const url = URL.parse('https://' + value)
  if (!url || url.pathname !== '/') return null
  const host = url.hostname.replace(/\.$/, '')
  const labels = host.split('.')
  if (host.length > 253 || labels.length < 2 || /^\d+$/.test(labels[labels.length - 1])) return null
  return labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ? host : null
}

export function normalizeDomains(entries: string[]) {
  const domains = new Set<string>()
  for (const entry of entries) {
    const domain = typeof entry === 'string' && normalizeDomain(entry)
    if (domain) domains.add(domain)
  }
  return [...domains]
}

export function protectedDomains(state: DomainState) {
  return state.active && state.phase === 'study' ? normalizeDomains(state.blockedDomains) : []
}

export function matchesDomain(url: URL, domains: string[]) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  const host = url.hostname.replace(/\.$/, '')
  return domains.some(domain => host === domain || host.endsWith('.' + domain))
}

export function evaluateDomain(url: string, state: DomainState): DomainDecision {
  const parsed = URL.parse(url) ?? URL.parse('https://' + url)
  return parsed && matchesDomain(parsed, protectedDomains(state))
    ? { action: 'block', reason: 'blocked-domain' }
    : { action: 'allow' }
}

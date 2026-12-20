// Structural subset of Feature 1's contract. No runtime dependency on the bridge.
export type StudyState = {
  active: boolean
  phase: 'idle' | 'study' | 'paused' | 'break'
  youtubeStudyMode: boolean
  approvedVideoIds: string[]
  approvedPlaylistIds: string[]
}
export type Evidence = {
  videoId?: string
  verifiedPlaylistVideoIds?: Record<string, string[]>
  isLive?: boolean
  isShort?: boolean
}
export type Decision = { action: 'allow' } | {
  action: 'block'
  reason: 'youtube-unapproved' | 'youtube-shorts' | 'youtube-live' | 'youtube-feed'
}
type Route =
  | { kind: 'video'; id: string; playlist?: string }
  | { kind: 'playlist'; id: string }
  | { kind: 'external' | 'invalid' | 'feed' | 'live' | 'shorts' }

const videoId = /^[A-Za-z0-9_-]{11}$/
const playlistId = /^[A-Za-z0-9_-]{2,128}$/
const hosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be',
  'www.youtu.be', 'youtube-nocookie.com', 'www.youtube-nocookie.com'])
const invalid = { kind: 'invalid' } as const

export function parseYouTube(input: string): Route {
  const raw = input.trim()
  if (!/^https?:\/\/[^/]/i.test(raw) || /[\s\\]/.test(raw)) return invalid
  let url: URL
  try { url = new URL(raw) } catch { return invalid }
  const host = url.hostname.replace(/\.$/, '')
  if (url.username || url.password) return invalid
  if (!hosts.has(host)) {
    return { kind: /\.(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(host) ? 'feed' : 'external' }
  }
  if (url.port) return invalid
  const path = url.pathname.replace(/\/$/, '')
  const query = url.searchParams
  if (/^\/shorts(?:\/|$)/.test(path)) return { kind: 'shorts' }
  if (/^\/live(?:\/|$)/.test(path) || path.endsWith('/live')) return { kind: 'live' }
  if (query.getAll('v').length > 1 || query.getAll('list').length > 1) return invalid
  const playlist = query.get('list') ?? undefined
  if (playlist !== undefined && !playlistId.test(playlist)) return invalid
  const shortHost = host.endsWith('youtu.be')
  const embedOnly = host.endsWith('youtube-nocookie.com')
  if (!shortHost && !embedOnly && path === '/playlist') {
    return playlist && !query.has('v') ? { kind: 'playlist', id: playlist } : invalid
  }
  let id: string | null
  if (shortHost || path.startsWith('/embed/')) {
    if (query.has('v') || query.has('playlist')) return invalid
    id = path.slice(shortHost ? 1 : 7)
  } else if (!embedOnly && path === '/watch') {
    id = query.get('v')
  } else return { kind: 'feed' }
  return id && videoId.test(id) ? { kind: 'video', id, playlist } : invalid
}

export function protecting(state: StudyState) {
  return state.active && state.phase === 'study' && state.youtubeStudyMode
}

const allow = { action: 'allow' } as const
const deny = { action: 'block', reason: 'youtube-unapproved' } as const

/** Evaluate document destinations only. Never apply this to media or API requests. */
export function evaluateYouTube(url: string, state: StudyState, evidence: Evidence = {}): Decision {
  if (!protecting(state)) return allow
  const route = parseYouTube(url)
  if (route.kind === 'external') return allow
  if (route.kind === 'shorts' || evidence.isShort) return { action: 'block', reason: 'youtube-shorts' }
  if (route.kind === 'live' || evidence.isLive) return { action: 'block', reason: 'youtube-live' }
  if (route.kind === 'feed') return { action: 'block', reason: 'youtube-feed' }
  if (route.kind === 'playlist') return state.approvedPlaylistIds.includes(route.id) ? allow : deny
  if (route.kind !== 'video' || (evidence.videoId !== undefined && evidence.videoId !== route.id)) return deny
  if (state.approvedVideoIds.includes(route.id)) return allow
  const verified = evidence.verifiedPlaylistVideoIds
  return verified && state.approvedPlaylistIds.some(key =>
    Object.hasOwn(verified, key) && Array.isArray(verified[key]) && verified[key].includes(route.id)
  ) ? allow : deny
}

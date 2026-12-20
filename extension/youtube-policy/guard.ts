import { evaluateYouTube, parseYouTube, protecting, type Decision, type Evidence, type StudyState } from './index'

const rows = [
  'ytd-browse:not([hidden]) #primary yt-item-section-renderer yt-lockup-view-model h3 a[href]',
  'ytd-playlist-video-list-renderer ytd-playlist-video-renderer a#video-title[href]',
  'ytm-playlist-video-list-renderer ytm-playlist-video-renderer a[href]'
].join(',')

/** A replacement snapshot, never a union with old or unloaded entries. */
export function readCourse(doc: Document, state: StudyState) {
  const route = parseYouTube(doc.URL)
  if (route.kind !== 'playlist' || !state.approvedPlaylistIds.includes(route.id)) return
  const ids = new Set<string>()
  for (const anchor of doc.querySelectorAll<HTMLAnchorElement>(rows)) {
    if (anchor.closest('[hidden]')) continue
    const item = parseYouTube(anchor.href)
    if (item.kind !== 'video' || item.playlist !== route.id) continue
    const index = new URL(anchor.href).searchParams.getAll('index')
    if (index.length === 1 && /^[1-9]\d*$/.test(index[0])) ids.add(item.id)
  }
  return { playlist: route.id, ids: [...ids] }
}

type Hooks = {
  evidence(): Evidence
  replaceCourse(playlist: string, ids: string[]): void
  onDecision(url: string, decision: Decision): void
  hasOverride?(url: string, reason: Extract<Decision, { action: 'block' }>['reason']): boolean
}

/** Mount in each YouTube document. Recreate for a new focus session. */
export function mountYouTubeGuard(doc: Document, initial: StudyState, hooks: Hooks) {
  const win = doc.defaultView!
  const controller = new AbortController()
  const options = { capture: true, signal: controller.signal }
  let state = initial
  let previous = ''
  let snapshot = ''
  let timer: number | undefined
  let closed = false
  let playlistPage = false
  let observedPlayer: Element | null = null
  const playerObserver = new MutationObserver(enforce)

  function observePlayer() {
    const player = doc.getElementById('movie_player')
    if (player === observedPlayer) return
    observedPlayer = player
    playerObserver.disconnect()
    if (player) playerObserver.observe(player, { attributes: true, attributeFilter: ['class', 'data-video-id'] })
    enforce()
  }

  function enforce() {
    if (closed) return
    const url = doc.URL
    const route = parseYouTube(url)
    const enabled = protecting(state)
    const evidence = enabled ? { ...hooks.evidence() } : {}
    if (enabled && route.kind === 'video') {
      const player = doc.querySelector('#movie_player')
      const id = player?.getAttribute('data-video-id') ||
        doc.querySelector('ytd-watch-flexy:not([hidden])[video-id]')?.getAttribute('video-id')
      const title = player?.querySelector<HTMLAnchorElement>('a.ytp-title-link[href]')
      const embedded = title && parseYouTube(title.href)
      evidence.videoId ??= id || (embedded?.kind === 'video' ? embedded.id : undefined)
      evidence.isLive ||= !!player?.classList.contains('ytp-live')
      evidence.isShort ||= !!doc.querySelector('ytd-reel-video-renderer[is-active]')
    }
    let decision = evaluateYouTube(url, state, evidence)
    if (decision.action === 'block' && hooks.hasOverride?.(url, decision.reason)) {
      decision = { action: 'allow' }
    }
    // A playlist grants browsing its rows, never inline preview playback.
    if (decision.action === 'block' || (enabled && route.kind === 'playlist')) {
      for (const media of doc.querySelectorAll<HTMLMediaElement>('video,audio')) {
        if (!media.paused) media.pause()
      }
    }
    const key = url + ' ' + (decision.action === 'block' ? decision.reason : 'allow')
    if (key !== previous) {
      previous = key
      hooks.onDecision(url, decision)
    }
  }

  function scan() {
    win.clearTimeout(timer)
    timer = undefined
    if (closed || !protecting(state)) return
    const course = readCourse(doc, state)
    const key = JSON.stringify(course) ?? ''
    if (key !== snapshot) {
      snapshot = key
      if (course) hooks.replaceCourse(course.playlist, course.ids)
    }
  }

  function navigate() {
    playlistPage = parseYouTube(doc.URL).kind === 'playlist'
    if (protecting(state)) observePlayer()
    enforce()
    scan()
  }

  const observer = new MutationObserver(changes => {
    if (!protecting(state)) return
    if (playlistPage) {
      if (timer === undefined) timer = win.setTimeout(scan, 100)
      return
    }
    if (!observedPlayer?.isConnected) observePlayer()
    if (changes.some(({ attributeName, target }) =>
      attributeName === 'video-id' || attributeName === 'is-active' ||
      (attributeName === 'href' && target instanceof Element && target.matches('a.ytp-title-link'))
    )) enforce()
  })

  function update(next: StudyState) {
    if (closed) return
    state = next
    observer.disconnect()
    playerObserver.disconnect()
    observedPlayer = null
    if (protecting(state)) {
      observer.observe(doc, { subtree: true, childList: true, attributes: true,
        attributeFilter: ['href', 'hidden', 'video-id', 'is-active'] })
    }
    navigate()
  }
  for (const event of ['play', 'playing', 'loadedmetadata']) doc.addEventListener(event, enforce, options)
  for (const event of ['pageshow', 'popstate', 'hashchange', 'yt-navigate-finish', 'yt-page-data-updated']) {
    win.addEventListener(event, navigate, options)
  }
  win.navigation?.addEventListener('currententrychange', navigate, options)
  update(initial)
  return {
    update,
    dispose() {
      closed = true
      controller.abort()
      observer.disconnect()
      playerObserver.disconnect()
      win.clearTimeout(timer)
    }
  }
}

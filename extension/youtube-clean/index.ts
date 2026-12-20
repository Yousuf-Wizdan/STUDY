import { defaultYouTubeCleanSettings, type YouTubeCleanSettings } from './settings'
import { studyStyles } from './styles'

type StudyState = {
  active: boolean
  phase: 'idle' | 'study' | 'paused' | 'break'
  youtubeStudyMode: boolean
}

type Options = {
  settings?: Partial<YouTubeCleanSettings>
  returnToLecture?: () => Promise<void>
}

const mounts = new WeakMap<Document, () => void>()

function homeMessage(doc: Document, returnToLecture: Options['returnToLecture'], signal: AbortSignal) {
  const message = doc.createElement('section')
  message.id = 'studyline-youtube-home'
  message.setAttribute('aria-label', 'Studyline')
  const heading = doc.createElement('h1')
  heading.textContent = "You're in Study Mode."
  const detail = doc.createElement('p')
  detail.textContent = 'Continue your lecture or open an approved course.'
  message.append(heading, detail)

  if (returnToLecture) {
    const button = doc.createElement('button')
    button.type = 'button'
    button.textContent = 'Return to lecture'
    detail.setAttribute('role', 'status')
    button.addEventListener('click', async () => {
      if (button.disabled) return
      button.disabled = true
      try {
        await returnToLecture()
      } catch {
        detail.textContent = 'Could not open your lecture. Try again or open an approved course.'
      } finally {
        button.disabled = false
      }
    }, { signal })
    message.append(button)
  }
  return message
}

export function mountYouTubeClean(doc: Document, state: StudyState, options: Options = {}): () => void {
  mounts.get(doc)?.()
  const view = doc.defaultView
  if (!state.active || state.phase !== 'study' || !state.youtubeStudyMode ||
      !view || !doc.body || !['www.youtube.com', 'youtube.com'].includes(doc.location.hostname)) {
    return () => {}
  }

  const settings = { ...defaultYouTubeCleanSettings, ...options.settings }
  const sheet = new view.CSSStyleSheet()
  sheet.replaceSync(studyStyles(settings))
  doc.adoptedStyleSheets.push(sheet)
  const listeners = new view.AbortController()
  const { signal } = listeners
  const message = settings.hideRecommendations ? homeMessage(doc, options.returnToLecture, signal) : null
  function placeMessage() {
    const home = doc.querySelector('ytd-browse[page-subtype="home"]:not([hidden])')
    if (message && home && message.parentElement !== home) home.prepend(message)
  }
  if (message) {
    placeMessage()
    doc.addEventListener('yt-navigate-finish', placeMessage, { signal })
    doc.addEventListener('yt-page-data-updated', placeMessage, { signal })
    view.addEventListener('pageshow', placeMessage, { signal })
    view.addEventListener('popstate', placeMessage, { signal })
  }

  function cleanup() {
    if (mounts.get(doc) !== cleanup) return
    mounts.delete(doc)
    listeners.abort()
    message?.remove()
    doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter(other => other !== sheet)
  }
  mounts.set(doc, cleanup)
  return cleanup
}

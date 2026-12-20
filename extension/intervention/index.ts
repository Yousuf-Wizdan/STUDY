import mochi from '../../src/renderer/art/cat-studying.svg'
import './style.css'
import type { Context, InterventionActions, Session, UnlockView } from './types'
export { createLaterList, createReturnAdapter } from './adapters'
export type { InterventionActions, UnlockView } from './types'

function message(context: Context) {
  const host = URL.parse(context.url)?.hostname.replace(/^www\./, '')
  const site = host === 'kick.com' ? 'Kick' : host || 'This site'
  return {
    'blocked-domain': site + ' is paused during study time.',
    'youtube-unapproved': 'This video isn’t on your study list.',
    'youtube-shorts': 'YouTube Shorts are paused during study time.',
    'youtube-live': 'Livestreams are paused during study time.',
    'youtube-feed': 'Your YouTube feed can wait until your break.'
  }[context.reason]
}

function clock(seconds: number) {
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60]
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600))
  return parts.map(n => String(n).padStart(2, '0')).join(':')
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function icon(path: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const line = document.createElementNS(svg.namespaceURI, 'path')
  line.setAttribute('d', path)
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.append(line)
  return svg
}

export function mountIntervention(root: HTMLElement, context: Context, state: Session, actions: InterventionActions) {
  const page = element('main', '', 'sl-guard')
  const brand = element('div', 'Studyline', 'brand')
  brand.prepend(icon('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'))
  const content = element('section')
  const cat = element('img')
  cat.src = mochi
  cat.alt = ''
  const heading = element('h1')
  const detail = element('p')
  const work = element('div', '', 'work')
  const subject = element('div', state.subject.trim(), 'subject')
  const task = element('h2', state.task.trim())
  const timer = element('div', '', 'timer')
  timer.role = 'timer'
  const digits = element('strong')
  timer.append(digits, state.endsAt === null ? ' studied' : ' remaining')
  work.append(subject, task, timer)
  const status = element('div', '', 'status')
  status.role = 'status'
  const dialog = element('dialog')
  const error = element('div', '', 'status')
  error.role = 'alert'
  const start = Date.now()
  let disposed = false
  let busy = false
  let saved = false
  let interval: number | undefined
  let stopDelay: (() => void) | undefined
  const live = () => state.active && state.phase === 'study' && state.sessionId === context.sessionId &&
    (state.endsAt === null || state.endsAt > Date.now())
  const connected = actions.connected !== false

  function button(label: string, style: string, run: () => Promise<void>, failure: string) {
    const control = element('button', label, style)
    control.type = 'button'
    control.onclick = async () => {
      if (busy || disposed || (control !== primary && !live())) return
      busy = true
      status.textContent = error.textContent = ''
      try {
        await run()
      } catch {
        const notice = dialog.open ? error : status
        notice.textContent = saved && control === save ? 'Saved. Try returning to study again.' : failure
      } finally {
        busy = false
      }
    }
    return control
  }

  const primary = button('', 'primary', () => actions.returnToStudy(), 'Couldn’t return. Open Studyline or try again.')
  const save = button('Save for later', 'save', async () => {
    await actions.saveForLater()
    if (disposed || !live()) return
    saved = true
    save.textContent = 'Saved for later'
    status.textContent = 'Saved for this session. Returning to study…'
    await new Promise<void>(resolve => {
      const delay = window.setTimeout(resolve, 750)
      stopDelay = () => { window.clearTimeout(delay); resolve() }
    })
    stopDelay = undefined
    if (!disposed && live()) await actions.returnToStudy()
  }, 'Couldn’t save this page. Please try again.')
  save.prepend(icon('M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z'))
  const request = button(state.protection === 'deep' ? 'Deep Focus options' : 'Request temporary access',
    'quiet', () => actions.requestUnlock(), 'Access options are unavailable. Try again.')
  const secondary = element('div', '', 'secondary')
  secondary.append(save, request)
  content.append(cat, heading, detail, work, primary, secondary, status)
  page.append(brand, content, dialog)
  root.replaceChildren(page)

  function close() {
    dialog.close()
    dialog.replaceChildren()
    actions.unlock?.cancel()
  }
  dialog.oncancel = event => {
    event.preventDefault()
    close()
  }

  function show(view: UnlockView | null) {
    const unlock = actions.unlock
    if (disposed || !unlock || !live() || !connected) return
    if (!view) {
      dialog.close()
      dialog.replaceChildren()
      return
    }
    const titles = {
      gentle: 'Still need this page?', countdown: 'Take a moment', reason: 'What do you need this page for?',
      confirm: 'Allow temporary access?', deep: 'Deep Focus is on', emergency: 'Exit Focus Guard?'
    }
    const description = view.kind === 'countdown' ? clock(Math.max(0, Math.ceil(view.seconds))) + ' remaining'
      : {
        gentle: 'You can go straight back to your study task.',
        reason: 'Give a short reason for temporary access.',
        confirm: 'Continue only if this page helps with your task.',
        deep: 'Temporary access is off. You can still exit in an emergency.',
        emergency: 'This will end protection for your study session.'
      }[view.kind]
    const previous = dialog.querySelector('p')
    if (view.kind === 'countdown' && previous && dialog.dataset.kind === view.kind) {
      previous.textContent = description
      return
    }
    dialog.dataset.kind = view.kind
    dialog.setAttribute('aria-label', titles[view.kind])
    dialog.replaceChildren(element('h2', titles[view.kind]), element('p', description))
    const reason = element('textarea')
    reason.maxLength = 300
    reason.setAttribute('aria-label', 'Reason')
    if (view.kind === 'reason') dialog.append(reason)
    const cancel = element('button', 'Back to study options', 'primary')
    cancel.onclick = close
    dialog.append(cancel)
    if (view.kind !== 'countdown') {
      const label = { gentle: 'Continue', reason: 'Submit reason', confirm: 'Allow temporarily',
        deep: 'Emergency exit', emergency: 'Confirm emergency exit' }[view.kind]
      dialog.append(button(label, 'quiet', async () => {
        if (view.kind === 'reason' && !reason.value.trim()) {
          error.textContent = 'Enter a reason to continue.'
          reason.focus()
          return
        }
        await unlock.submit(view.kind, reason.value.trim() || undefined)
      }, 'Couldn’t continue. Please try again.'))
    }
    error.textContent = ''
    dialog.append(error)
    if (!dialog.open) dialog.showModal()
    if (view.kind === 'reason') reason.focus()
    else cancel.focus()
  }

  function render() {
    const studying = live()
    const lecture = actions.resource === 'lecture'
    const missing = actions.resource === 'missing'
    const paused = state.phase === 'paused' || state.phase === 'break'
    heading.textContent = !studying ? (paused ? 'Study time is paused.' : 'Your study session has ended.')
      : !connected ? 'Studyline is disconnected.'
      : missing ? 'Pick up where you left off.'
      : lecture ? 'Let’s stay with your lecture.' : 'Let’s stay with your task.'
    detail.textContent = !studying ? 'You can close this tab or return to Studyline.'
      : !connected ? 'Open the desktop app to reconnect.'
      : missing ? 'No study material is open. Continue in Studyline.' : message(context)
    work.hidden = !studying || !connected
    secondary.hidden = !studying || !connected
    primary.textContent = !studying || !connected || missing ? 'Open Studyline' : lecture ? 'Return to lecture' : 'Return to study'
    primary.append(icon('M4 12h16m-7-7 7 7-7 7'))
    if (!studying && dialog.open) close()
  }

  function tick() {
    if (!live()) {
      window.clearInterval(interval)
      unsubscribe?.()
      unsubscribe = undefined
      status.textContent = ''
      render()
      return
    }
    digits.textContent = clock(state.endsAt === null
      ? Math.floor(((actions.elapsedMs ?? 0) + Date.now() - start) / 1000)
      : Math.ceil((state.endsAt - Date.now()) / 1000))
  }
  render()
  let unsubscribe = connected && live() ? actions.unlock?.subscribe(show) : undefined
  timer.hidden = state.endsAt === null && actions.elapsedMs === undefined
  if (connected && live() && !timer.hidden) {
    tick()
    interval = window.setInterval(tick, 1000)
  }
  function keyboard(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.repeat && !event.isComposing && !event.defaultPrevented &&
      !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && !dialog.open &&
      (event.target === document.body || event.target === root)) {
      event.preventDefault()
      primary.click()
    }
  }
  document.addEventListener('keydown', keyboard)
  return () => {
    if (disposed) return
    disposed = true
    document.removeEventListener('keydown', keyboard)
    window.clearInterval(interval)
    stopDelay?.()
    unsubscribe?.()
    if (dialog.open) close()
    page.remove()
  }
}

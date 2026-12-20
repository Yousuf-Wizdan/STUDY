import type { Target, UnlockController, UnlockView } from './index'

type Client = Pick<UnlockController, 'read' | 'start' | 'cancel' | 'submitReason' | 'emergencyExit'>
type Actions = {
  returnToStudy(): Promise<void>
  resumeDestination(): Promise<void>
}

// Mount in a trusted extension document. Unmounting preserves an unfinished wait.
export function mountUnlock(root: HTMLElement, target: Target, client: Client, actions: Actions) {
  const doc = root.ownerDocument
  const panel = doc.createElement('section')
  panel.className = 'studyline-unlock'
  root.append(panel)
  let disposed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let busy = false
  const message = doc.createElement('p')
  message.setAttribute('role', 'alert')

  function button(label: string, action: () => Promise<void>, primary = false) {
    const control = doc.createElement('button')
    control.type = 'button'
    control.textContent = label
    if (primary) control.className = 'primary'
    control.onclick = () => void perform(action)
    return control
  }

  async function perform(action: () => Promise<void>) {
    if (busy || disposed) return
    busy = true
    clearTimeout(timer)
    message.textContent = ''
    try {
      await action()
    } catch {
      if (!disposed) {
        message.textContent = 'Could not complete that action. Check the Studyline connection and try again.'
        if (!panel.contains(message)) panel.append(message)
        if (!panel.querySelector('button.primary')) {
          panel.append(button('Return to study', () => actions.returnToStudy(), true))
        }
        if (!panel.querySelector('button.retry')) {
          const retry = button('Try again', refresh)
          retry.className = 'retry'
          panel.append(retry)
        }
      }
    } finally {
      busy = false
    }
  }

  async function refresh() {
    show(await client.read(target))
  }

  async function apply(result: Promise<UnlockView>) {
    const view = await result
    if (disposed) return
    if (view.status === 'temporarily-allowed') await actions.resumeDestination()
    else show(view)
  }

  function show(view: UnlockView, confirmExit = false) {
    if (disposed) return
    const { level, status } = view
    const waiting = status === 'waiting'
    const seconds = Math.ceil(view.remainingMs / 1000)
    const digits = '00:' + String(seconds).padStart(2, '0')
    const clock = panel.querySelector('[role=timer]')
    if (waiting) {
      timer = setTimeout(() => void perform(refresh), (view.remainingMs - 1) % 1000 + 1)
      if (clock) {
        clock.textContent = digits
        return
      }
    }
    const mode = doc.createElement('strong')
    mode.textContent = { gentle: 'Gentle', strict: 'Strict', deep: 'Deep Focus' }[level]
    const heading = doc.createElement('h2')
    heading.setAttribute('aria-live', 'polite')
    heading.textContent = 'Still want to open ' + new URL(target.url).hostname.replace(/^www\./, '') + '?'
    const detail = doc.createElement('p')
    const back = button('Return to study', async () => {
      try { await client.cancel(target) }
      finally { if (!disposed) await actions.returnToStudy() }
    }, true)
    panel.replaceChildren(mode, heading, detail)
    const controls = doc.createElement('div')
    controls.append(back)
    if (level === 'deep') {
      heading.textContent = confirmExit ? 'End protection for this session?' : 'Keep this time for studying'
      detail.textContent = confirmExit
        ? 'This will lift protection across all tabs for the rest of this session.'
        : 'This site stays blocked until your session ends. In an emergency, you can choose to end protection.'
      if (confirmExit) {
        controls.append(button('Keep protection on', async () => show(view)),
          button('End protection now', async () => {
            const result = await client.emergencyExit(target, 'end-protection')
            if (!result) throw new Error()
            if (!disposed) await actions.resumeDestination()
          }))
      } else controls.append(button('Emergency exit', async () => show(view, true)))
    } else if (!view.available) {
      heading.textContent = 'Unlock unavailable'
      detail.textContent = 'Check your study session and try again.'
      controls.append(button('Try again', refresh))
    } else if (waiting) {
      detail.textContent = 'Take a moment to decide. You can cancel at any time.'
      const time = doc.createElement('div')
      time.setAttribute('role', 'timer')
      time.textContent = digits
      panel.append(time)
      controls.append(button('Cancel request', async () => show(await client.cancel(target))))
    } else if (status === 'awaiting-reason') {
      heading.textContent = 'Why do you need access?'
      detail.textContent = 'Write a short reason. Studyline won’t save it.'
      const input = doc.createElement('input')
      input.autocomplete = 'off'
      input.spellcheck = false
      input.maxLength = 160
      input.setAttribute('aria-label', 'Reason for access')
      const allow = button('Allow for 5 minutes', () => apply(client.submitReason(target, input.value)))
      allow.disabled = true
      input.oninput = () => { allow.disabled = !input.value.trim() }
      panel.append(input)
      controls.append(allow, button('Cancel request', async () => show(await client.cancel(target))))
    } else if (status === 'temporarily-allowed') {
      detail.textContent = 'Temporary access is active in this tab.'
      controls.append(button('Continue', () => apply(client.read(target))))
    } else {
      if (status === 'expired') heading.textContent = 'Temporary access has ended'
      if (status === 'cancelled') heading.textContent = 'Request cancelled'
      detail.textContent = level === 'gentle'
        ? 'You set this site aside for study time. You can open it briefly in this tab.'
        : 'Wait 30 seconds, then give a short reason to open this in your tab for up to 5 minutes.'
      controls.append(button(level === 'gentle' ? 'Allow for 5 minutes' : 'Start 30-second wait',
        () => apply(client.start(target, level))))
    }
    panel.append(controls, message)
  }

  void perform(refresh)
  return () => {
    disposed = true
    clearTimeout(timer)
    panel.remove()
  }
}

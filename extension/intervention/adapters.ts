// Keep these ports independent of the service worker and the policy modules.
type Tab = { id?: number; windowId: number; url?: string; pendingUrl?: string }
type Destination = { url: string; tabId?: number }
type ReturnPorts = {
  tabs: {
    query(filter: object): Promise<Tab[]>
    update(id: number, changes: { active: true }): Promise<Tab>
    create(options: { url: string; active: true }): Promise<Tab>
  }
  windows: { update(id: number, changes: { focused: true }): Promise<unknown> }
  resource(): Destination | null
  approved(url: string): boolean
  focusStudyline(): Promise<void>
}

function web(address: string) {
  const url = URL.parse(address)
  return url && ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url : null
}

function video(url: URL) {
  const id = url.hostname === 'youtu.be' ? url.pathname.slice(1)
    : /^(www\.|m\.)?youtube\.com$/.test(url.hostname) && url.pathname === '/watch'
      ? url.searchParams.get('v') : null
  return id && /^[\w-]{11}$/.test(id) ? id : null
}

function identity(url: URL) {
  const id = video(url)
  return id ? 'video:' + id : url.origin + url.pathname + url.search
}

export function createReturnAdapter(block: { tabId: number; url: string }, ports: ReturnPorts) {
  let running: Promise<void> | undefined
  let opened: string | undefined
  async function navigate() {
    try {
      const target = ports.resource()
      const url = target && web(target.url)
      const blocked = web(block.url)
      if (url && url.protocol === 'https:' && blocked && identity(url) !== identity(blocked)
        && ports.approved(url.href)) {
        const key = identity(url)
        const tabs = await ports.tabs.query({})
        // Approval and the current session can change while querying the browser.
        if (ports.resource()?.url !== target.url || !ports.approved(url.href)) return ports.focusStudyline()
        const matches = tabs.filter(tab => {
          const current = web(tab.pendingUrl || tab.url || '')
          return tab.id !== undefined && tab.id !== block.tabId && current?.protocol === 'https:' &&
            identity(current) === key && ports.approved(current.href)
        })
        const existing = matches.find(tab => tab.id === target.tabId) ?? matches[0]
        // A redirect back to the guard must never cause a chain of new tabs.
        if (existing?.id !== undefined || opened !== key) {
          if (existing?.id === undefined) opened = key
          const tab = existing?.id !== undefined
            ? await ports.tabs.update(existing.id, { active: true })
            : await ports.tabs.create({ url: url.href, active: true })
          await ports.windows.update(tab.windowId, { focused: true })
          return
        }
      }
    } catch {
      // The tab may have closed or the browser may have revoked access.
    }
    await ports.focusStudyline()
  }
  return () => running ??= navigate().finally(() => { running = undefined })
}

// Own one instance per focus session and discard it on session change.
export function createLaterList() {
  const entries = new Set<string>()
  return {
    async save(address: string) {
      const url = web(address)
      if (!url) throw new Error('Invalid destination')
      const id = video(url)
      entries.add(id ? 'https://www.youtube.com/watch?v=' + id : url.origin + url.pathname)
    },
    list: () => [...entries],
    clear: () => entries.clear()
  }
}

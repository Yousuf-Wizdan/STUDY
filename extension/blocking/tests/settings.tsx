import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { BlockedSitesSettings, createBlockedSitesStore } from '../settings'

function mount(store: ReturnType<typeof createBlockedSitesStore>, initial: string[]) {
  function Settings() {
    const [domains, setDomains] = useState(initial)
    return <BlockedSitesSettings domains={domains} onSave={async next => {
      await store.save(next)
      setDomains(next)
    }} />
  }
  createRoot(document.body).render(<Settings />)
}

export async function show(store: ReturnType<typeof createBlockedSitesStore>) {
  mount(store, await store.load())
}

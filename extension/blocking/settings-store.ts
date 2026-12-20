import { normalizeDomains, suggestedDomains } from './index'

const key = 'focusGuard.blockedDomains'

export function createBlockedSitesStore(local: {
  get(key: string): Promise<Record<string, unknown>>
  set(values: Record<string, string[]>): Promise<void>
}) {
  return {
    async load() {
      const value = (await local.get(key))[key]
      return Array.isArray(value) ? normalizeDomains(value) : [...suggestedDomains]
    },
    async save(domains: string[]) {
      await local.set({ [key]: normalizeDomains(domains) })
    }
  }
}

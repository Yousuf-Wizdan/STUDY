import { useId, useState } from 'react'
import { normalizeDomain, normalizeDomains, suggestedDomains } from './index'
import './settings.css'

export { createBlockedSitesStore } from './settings-store'

type Props = {
  domains: string[]
  onSave(domains: string[]): Promise<void>
}

export function BlockedSitesSettings({ domains, onSave }: Props) {
  const id = useId()
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [retry, setRetry] = useState<string[] | null>(null)
  const list = normalizeDomains(domains)
  const suggestions = suggestedDomains.filter(domain => !list.includes(domain))

  async function save(next: string[]) {
    setSaving(true)
    setError('')
    setRetry(null)
    try {
      await onSave(next)
      setInput('')
    } catch {
      setError('Could not save blocked sites.')
      setRetry(next)
    } finally {
      setSaving(false)
    }
  }

  function add() {
    const domain = normalizeDomain(input)
    if (!domain) setError('Enter a domain like kick.com without a path, port or https://.')
    else if (list.includes(domain)) setError('This domain is already on the list.')
    else void save([...list, domain])
  }

  return <section className="blocked-sites" aria-labelledby={id}>
    <header><h2 id={id}>Blocked sites</h2>
      <strong role="status">{list.length} {list.length === 1 ? 'domain' : 'domains'}</strong>
    </header>
    <p>During protected study, block these sites and their subdomains. Access returns on breaks and pauses.</p>
    <fieldset disabled={saving}>
      <form onSubmit={event => { event.preventDefault(); add() }}>
        <label htmlFor={id + '-domain'}>Domain</label>
        <div>
          <input id={id + '-domain'} autoComplete="off" spellCheck={false} value={input} placeholder="example.com"
            aria-describedby={error ? id + '-error' : undefined} aria-invalid={!!error && !retry}
            onChange={event => { setInput(event.target.value); setError(''); setRetry(null) }} />
          <button type="submit">Add</button>
        </div>
      </form>
      {error && <p role="alert" id={id + '-error'}>{error}
        {retry && <button type="button" onClick={() => void save(retry)}>Retry</button>}
      </p>}
      {list.length ? <ul>{list.map(domain => <li key={domain}>
        <span>{domain}</span>
        <button type="button" aria-label={'Remove ' + domain}
          onClick={() => void save(list.filter(item => item !== domain))}>Remove</button>
      </li>)}</ul> : <p>No sites blocked. Add a domain or choose a suggestion.</p>}
      {suggestions.length > 0 && <>
        <h3>Suggested distractions</h3>
        <div>{suggestions.map(domain => <button type="button" key={domain}
          onClick={() => void save([...list, domain])}>+ {domain}</button>)}</div>
      </>}
      <button type="button" onClick={() => void save([...suggestedDomains])}>Restore defaults</button>
    </fieldset>
  </section>
}

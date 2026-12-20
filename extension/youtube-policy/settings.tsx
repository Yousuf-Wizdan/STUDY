import { useState } from 'react'
import { parseYouTube } from './index'
import './settings.css'

export type Resource = { kind: 'video' | 'playlist'; id: string; name: string }
const key = 'studyline.youtube.resources.v1'

export function resourceUrl(item: Resource) {
  return 'https://www.youtube.com/' + (item.kind === 'video' ? 'watch?v=' : 'playlist?list=') + item.id
}

export function approvals(items: Resource[]) {
  const ids = (kind: Resource['kind']) => items.filter(item => item.kind === kind).map(item => item.id)
  return { approvedVideoIds: ids('video'), approvedPlaylistIds: ids('playlist') }
}

// Only use in a trusted extension settings page or Studyline renderer.
export function loadResources(): Resource[] {
  const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(data) || !data.every(item => {
    if (!item || typeof item.name !== 'string' || typeof item.id !== 'string') return false
    const parsed = parseYouTube(resourceUrl(item))
    return (parsed.kind === 'video' || parsed.kind === 'playlist') &&
      parsed.kind === item.kind && parsed.id === item.id
  })) throw new Error('Invalid saved YouTube resources')
  return data
}

export function CourseSettings({ onChange, onOpen }: {
  onChange(items: Resource[]): void
  onOpen(url: string): void
}) {
  const [items, setItems] = useState(() => {
    try { return loadResources() } catch { return null }
  })
  const [link, setLink] = useState('')
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<Resource>()
  const [error, setError] = useState('')
  const route = parseYouTube(link)
  if (!items) return <p role="alert">Could not read local courses. Check storage access and reopen settings.</p>

  function reset() {
    setEditing(undefined)
    setLink('')
    setName('')
    setError('')
  }
  function save(next: Resource[]) {
    try { localStorage.setItem(key, JSON.stringify(next)) }
    catch { setError('Could not save on this device. Check local storage and retry.'); return }
    setItems(next)
    reset()
    onChange(next)
  }

  return <section className="yt-courses" aria-label="YouTube study resources">
    <h3>YouTube study resources <small role="status">{items.length} approved</small></h3>
    <p>{items.length ? 'Open a course playlist and scroll to load more lectures. If a lecture is missing, approve its video link separately.'
      : 'With no approvals, YouTube Study Mode blocks all YouTube pages during study. Add a lecture or course before starting.'}</p>
    <form onSubmit={event => {
      event.preventDefault()
      if (editing) return save(items.map(item => item === editing ? { ...item, name: name.trim() } : item))
      if (route.kind !== 'video' && route.kind !== 'playlist') {
        return setError('Paste a full YouTube video or playlist link. Shorts and live links cannot be added.')
      }
      if (items.some(item => item.id === route.id && item.kind === route.kind)) return setError('Already approved.')
      save([...items, { id: route.id, kind: route.kind, name: name.trim() }])
    }}>
      {!editing && <label>Video or playlist URL
        <input value={link} placeholder="https://www.youtube.com/playlist?list=…" onChange={event => {
          setLink(event.target.value)
          setError('')
        }}/>
      </label>}
      {!editing && route.kind === 'video' && route.playlist &&
        <p>Only this video will be approved. Paste the playlist page URL to add the course.</p>}
      <label>Course name (optional)
        <input maxLength={100} value={name} onChange={event => setName(event.target.value)}/>
      </label>
      {error && <span role="alert">{error}</span>}
      <div>
        <button className="primary">{editing ? 'Save name' : route.kind === 'playlist' ? 'Add playlist' : 'Add resource'}</button>
        {editing && <button type="button" onClick={reset}>Cancel</button>}
      </div>
    </form>
    {items.map(item => <div className="yt-resource" key={item.kind + item.id}>
      <span><strong>{item.name || item.id}</strong>
        <small>{item.kind === 'video' ? 'Video' : 'Playlist'}{item.name && ' · ' + item.id}</small>
      </span>
      <button type="button" onClick={() => onOpen(resourceUrl(item))}>Open</button>
      <button type="button" onClick={() => {
        reset()
        setEditing(item)
        setName(item.name)
      }}>Rename</button>
      <button type="button" onClick={() => save(items.filter(other => other !== item))}>Remove</button>
    </div>)}
    <small>Saved on this device. Shorts, live streams and feeds stay blocked during study.</small>
  </section>
}

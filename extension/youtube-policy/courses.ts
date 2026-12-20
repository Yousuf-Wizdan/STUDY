import { parseYouTube, protecting, type StudyState } from './index'

type Session = StudyState & { sessionId: string | null }

/** One instance in the extension worker. Losing this cache only removes grants. */
export class CourseMembership {
  private session: string | null = null
  private courses = new Map<string, string[]>()

  update(state: Session) {
    if (state.sessionId !== this.session || !state.active || !state.youtubeStudyMode) this.courses.clear()
    this.session = state.sessionId
    for (const id of this.courses.keys()) {
      if (!state.approvedPlaylistIds.includes(id)) this.courses.delete(id)
    }
  }

  replace(state: Session, senderUrl: string, playlist: string, ids: string[]) {
    const route = parseYouTube(senderUrl)
    if (!this.session || this.session !== state.sessionId || !protecting(state) ||
      route.kind !== 'playlist' || route.id !== playlist || !state.approvedPlaylistIds.includes(playlist)) return false
    if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string' && /^[\w-]{11}$/.test(id))) return false
    this.courses.set(playlist, [...new Set(ids)])
    return true
  }

  evidence() {
    return { verifiedPlaylistVideoIds: Object.fromEntries(this.courses) }
  }
}

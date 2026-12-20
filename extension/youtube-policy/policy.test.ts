import { CourseMembership } from './courses'
import { describe, expect, it } from 'vitest'
import { evaluateYouTube, parseYouTube, type StudyState } from './index'

const lecture = 'J7DzL2_Na80'
const next = 'My5w4MXWBew'
const other = 'dQw4w9WgXcQ'
const list = 'PL221E2BBF13BECF6C'
const yt = 'https://www.youtube.com'
const watch = (id: string) => yt + '/watch?v=' + id
const course = yt + '/playlist?list=' + list
const state: StudyState = { active: true, phase: 'study', youtubeStudyMode: true,
  approvedVideoIds: [lecture, next], approvedPlaylistIds: [list] }
const onlyCourse = { ...state, approvedVideoIds: [] }
const allow = { action: 'allow' }
const block = { action: 'block', reason: 'youtube-unapproved' }
const verified = { verifiedPlaylistVideoIds: { [list]: [lecture, next] } }

describe('YouTube destinations', () => {
  it.each([watch(lecture), watch(next) + '&t=4&si=abc', 'https://youtu.be/' + lecture + '?t=73',
    'https://m.youtube.com/watch?v=' + lecture, yt + '/embed/' + next + '?start=10',
    'https://www.youtube-nocookie.com/embed/' + lecture, 'https://youtube.com/watch?v=' + lecture + '&list=' + list
  ])('recognizes approved lecture %s', url => {
    expect(parseYouTube(url).kind).toBe('video')
    expect(evaluateYouTube(url, state)).toEqual(allow)
  })
  it.each(['', 'javascript:alert(1)', 'youtube.com/watch?v=' + lecture, watch('too-short'),
    watch(lecture + '0'), watch(lecture) + '&v=' + other, course + '&list=PL2', course + '&v=' + lecture,
    'https://user@youtube.com/watch?v=' + lecture, 'https://youtube.com:8877/watch?v=' + lecture,
    yt + '/embed/' + lecture + '?v=' + other, yt + '/embed/' + lecture + '?playlist=' + other, yt + '/watch?v=%00' + lecture, yt + '/playlist?list=',
    'https://youtu.be/' + lecture + '/extra'
  ])('rejects malformed or ambiguous input %s', url => {
    expect(parseYouTube(url).kind).toBe('invalid')
    expect(evaluateYouTube(url, state)).toEqual(block)
  })
  it.each(['youtube.com.example.org','notyoutube.com','yοutube.com','youtu.be.evil.test'])('never imports %s', host => {
    expect(parseYouTube('https://' + host + '/watch?v=' + lecture).kind).toBe('external')
  })
  it('leaves other sites and media delivery alone', () => {
    expect(evaluateYouTube('https://media.googlevideo.com/videoplayback', state)).toEqual(allow)
  })
  it.each(['/', '/feed/subscriptions', '/results?search_query=test', '/@channel'])('blocks feed %s', path => {
    expect(evaluateYouTube(yt + path, state)).toEqual({ action: 'block', reason: 'youtube-feed' })
  })
  it.each(['shorts', 'live'])('prioritizes %s over approvals', kind => {
    const expected = { action: 'block', reason: 'youtube-' + kind }
    expect(evaluateYouTube(yt + '/' + kind + '/' + lecture, state)).toEqual(expected)
    expect(evaluateYouTube(watch(lecture), state, { isLive: kind === 'live', isShort: kind === 'shorts' })).toEqual(expected)
  })
  it('denies inconsistent player evidence', () => {
    expect(evaluateYouTube(watch(lecture), state, { videoId: other })).toEqual(block)
  })
})

describe('course membership', () => {
  it('requires positive evidence even for a matching list and index', () => {
    const fake = watch(other) + '&list=' + list + '&index=1'
    for (const evidence of [undefined, verified, { verifiedPlaylistVideoIds: { PLother: [other] } }]) {
      expect(evaluateYouTube(fake, state, evidence)).toEqual(block)
    }
    expect(evaluateYouTube(watch(other), state)).toEqual(block)
  })
  it('supports course navigation, direct revisits and removal', () => {
    expect(evaluateYouTube(course, onlyCourse)).toEqual(allow)
    expect(evaluateYouTube(course + '2', onlyCourse)).toEqual(block)
    for (const id of [lecture, next, lecture]) {
      expect(evaluateYouTube(watch(id), onlyCourse, verified)).toEqual(allow)
    }
    expect(evaluateYouTube(watch(next), onlyCourse, { verifiedPlaylistVideoIds: { [list]: [lecture] } })).toEqual(block)
    expect(evaluateYouTube(watch(next), { ...onlyCourse, approvedPlaylistIds: [] }, verified)).toEqual(block)
  })
  it('protects only the active study phase', () => {
    for (const change of [{ active: false }, { youtubeStudyMode: false }, ...(['idle','paused','break'] as const).map(phase => ({ phase }))]) {
      expect(evaluateYouTube(watch(other), { ...state, ...change })).toEqual(allow)
    }
  })
})

it('binds snapshots to the approved sender, session and current course list', () => {
  const cache = new CourseMembership()
  const session = { ...onlyCourse, sessionId: 'session' }
  cache.update(session)
  const check = () => evaluateYouTube(watch(lecture), session, cache.evidence())
  expect(cache.replace(session, watch(lecture) + '&list=' + list, list, [lecture])).toBe(false)
  expect(cache.replace(session, course + '2', list, [lecture])).toBe(false)
  expect(cache.replace(session, course, list, ['bad'])).toBe(false)
  expect(check()).toEqual(block)
  expect(cache.replace(session, course, list, [lecture, next])).toBe(true)
  expect(check()).toEqual(allow)
  cache.replace(session, course, list, [next])
  expect(check()).toEqual(block)
  cache.replace(session, course, list, [lecture])
  cache.update({ ...session, approvedPlaylistIds: [] })
  cache.update(session)
  expect(check()).toEqual(block)
  cache.replace(session, course, list, [lecture])
  cache.update({ ...session, sessionId: 'new' })
  expect(cache.replace(session, course, list, [lecture])).toBe(false)
  expect(check()).toEqual(block)
})

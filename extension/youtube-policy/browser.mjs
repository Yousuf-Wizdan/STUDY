// Offline Playwright harness. Every request is fulfilled locally, including new tabs.
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const bundle = await build({
  stdin: { contents: `
    import { mountYouTubeGuard } from './guard'
    import { CourseSettings, approvals } from './settings'
    import { createRoot } from 'react-dom/client'
    if (location.hostname === 'settings.test') {
      createRoot(document.body).render(<CourseSettings onOpen={url => window.opened = url} onChange={items => window.saved = approvals(items)}/>)
    } else {
      window.decisions = []
      window.state = { active: true, phase: 'study', youtubeStudyMode: true,
        approvedVideoIds: [], approvedPlaylistIds: ['PLcourse'] }
      window.guard = mountYouTubeGuard(document, state, {
        evidence: () => ({ verifiedPlaylistVideoIds: JSON.parse(localStorage.getItem('verified') || '{}') }),
        replaceCourse: (key, ids) => localStorage.setItem('verified', JSON.stringify({ [key]: ids })),
        hasOverride: url => window.override === url,
        onDecision: (url, decision) => decisions.push(decision.reason || 'allow')
      })
    }`, resolveDir: 'extension/youtube-policy', loader: 'tsx' },
  bundle: true, jsx: 'automatic', outdir: 'out', write: false
})
const js = bundle.outputFiles.find(f => f.path.endsWith('.js')).text
const css = bundle.outputFiles.find(f => f.path.endsWith('.css')).text
const content = await build({ entryPoints: ['extension/core/content.ts'], bundle: true, write: false })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const context = await browser.newContext({ viewport: { width: 560, height: 650 } })
  await context.route('**/*', route => route.fulfill({ contentType: 'text/html',
    body: '<body style="margin:24px"><div id="movie_player"><video muted></video></div></body>' }))
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const open = async (tab, url) => {
    await tab.goto(url)
    await tab.addScriptTag({ content: js })
  }
  await page.goto('https://www.youtube.com/playlist?list=PLcourse')
  await page.evaluate(() => {
    window.sent = []
    window.chrome = { runtime: { connect: () => ({
      onDisconnect: { addListener() {} },
      onMessage: { addListener(listener) { window.receive = listener } },
      postMessage(message) { window.sent.push(message) }
    }) } }
  })
  await page.addScriptTag({ content: content.outputFiles[0].text })
  const message = {
    update: { state: { active: true, phase: 'study', sessionId: 'course-test', endsAt: null,
      youtubeStudyMode: true, approvedVideoIds: [], approvedPlaylistIds: ['PLcourse'] },
      expires: Date.now() + 60_000 },
    evidence: {}, overrides: [], clean: {}
  }
  await page.evaluate(message => window.receive(message), message)
  await page.evaluate(message => window.receive(message), {
    ...message, evidence: { verifiedPlaylistVideoIds: { PLcourse: ['J7DzL2_Na80'] } }
  })
  await page.evaluate(() => {
    history.pushState({}, '', '/watch?v=J7DzL2_Na80&list=PLcourse')
    window.dispatchEvent(new Event('yt-navigate-finish'))
  })
  assert.deepEqual(await page.evaluate(() => window.sent.filter(item => item.kind === 'decision')), [],
    'Fresh playlist membership must allow its lecture in the existing document')
  await page.evaluate(message => window.receive(message), message)
  assert.equal(await page.evaluate(() => window.sent.at(-1).reason), 'youtube-unapproved')
  console.log('Production content script: playlist evidence updates and revocation passed')
  const course = 'https://www.youtube.com/playlist?list=PLcourse'
  const first = '/watch?v=J7DzL2_Na80'
  const next = '/watch?v=My5w4MXWBew'
  const fake = '/watch?v=dQw4w9WgXcQ&list=PLcourse'
  await open(page, course)
  await page.evaluate(([first, next, fake]) => {
    const ids = [first, next, ...Array.from({ length: 998 }, (_, i) => '/watch?v=' + String(i).padStart(11,'0'))]
    document.body.insertAdjacentHTML('beforeend',
      '<ytd-browse><main id="primary"><yt-item-section-renderer>' +
      ids.map((url,i) => '<yt-lockup-view-model><h3><a href="' + url + '&list=PLcourse&index=' + (i+1) + '">Lecture</a></h3></yt-lockup-view-model>').join('') +
      '</yt-item-section-renderer></main></ytd-browse><a href="' + fake + '&index=5">Suggested</a>')
  }, [first, next, fake])
  await page.waitForFunction(() => JSON.parse(localStorage.verified).PLcourse.length === 1000)
  const result = tab => tab.evaluate(() => window.decisions.at(-1))
  const move = async url => page.evaluate(url => history.pushState({}, '', url), url)
  const play = tab => tab.evaluate(async () => {
    const video = document.querySelector('video')
    if (!video.srcObject) {
      const canvas = document.createElement('canvas')
      video.srcObject = canvas.captureStream(5)
      canvas.getContext('2d').fillRect(0,0,10,10)
    }
    try { await video.play() } catch (error) { if (error.name !== 'AbortError') throw error }
    return !video.paused
  })
  for (const path of [first, next, first]) {
    await move(path)
    assert.equal(await result(page), 'allow')
    assert.equal(await play(page), true)
  }
  await move(fake)
  assert.equal(await result(page), 'youtube-unapproved')
  assert.equal(await play(page), false)
  await page.goBack()
  assert.equal(await result(page), 'allow')
  await page.goForward()
  assert.equal(await result(page), 'youtube-unapproved')
  const tab = await context.newPage()
  await open(tab, new URL(fake, course).href)
  assert.equal(await result(tab), 'youtube-unapproved')
  await open(tab, new URL(next, course).href)
  assert.equal(await result(tab), 'allow')
  await move(course)
  await page.locator('yt-lockup-view-model').nth(1).evaluate(el => el.remove())
  await page.waitForFunction(() => JSON.parse(localStorage.verified).PLcourse.length === 999)
  await move(next)
  assert.equal(await result(page), 'youtube-unapproved')
  await page.evaluate(() => { window.override = location.href; window.guard.update(window.state) })
  assert.equal(await play(page), true)
  await page.evaluate(() => { window.override = undefined; window.guard.update(window.state) })
  assert.equal(await play(page), false)
  for (const phase of ['paused', 'break', 'idle']) {
    await page.evaluate(phase => window.guard.update({ ...window.state, phase }), phase)
    assert.equal(await play(page), true)
    await page.evaluate(() => window.guard.update(window.state))
    assert.equal(await page.locator('video').evaluate(v => v.paused), true)
  }
  await move(first)
  await page.evaluate(() => document.querySelector('#movie_player').classList.add('ytp-live'))
  assert.equal(await result(page), 'youtube-live')
  await page.evaluate(() => window.guard.update({ ...window.state, active: false }))
  assert.equal(await play(page), true)
  await page.evaluate(() => { window.guard.update(window.state); window.guard.dispose() })
  const before = await page.evaluate(() => window.decisions.length)
  await move(fake)
  assert.equal(await play(page), true)
  assert.equal(await page.evaluate(() => window.decisions.length), before)
  console.log('Chromium course, media, navigation, override and cleanup checks passed')

  await open(page, 'https://settings.test/')
  for (const file of ['style', 'patch']) {
    const content = await readFile('src/renderer/' + file + '.css', 'utf8')
    await page.addStyleTag({ content: content.replace('@import "tailwindcss";', '') })
  }
  await page.addStyleTag({ content: 'body {width:auto;height:auto}' + css })
  const button = name => page.getByRole('button', { name, exact: true }).first().click()
  const link = page.getByLabel('Video or playlist URL')
  await link.fill('https://youtube.com.example.org/watch?v=J7DzL2_Na80')
  await button('Add resource')
  await page.getByRole('alert').waitFor()
  await link.fill(course)
  await button('Add playlist')
  await button('Open')
  assert.equal(await page.evaluate(() => window.opened), course)
  await button('Rename')
  await page.getByLabel('Course name').fill('Linear algebra')
  await button('Save name')
  await link.fill(new URL(first, course).href)
  await button('Add resource')
  assert.deepEqual(await page.evaluate(() => window.saved), { approvedVideoIds: ['J7DzL2_Na80'], approvedPlaylistIds: ['PLcourse'] })
  await mkdir('artifacts/screens', { recursive: true })
  await page.screenshot({ path: 'artifacts/screens/youtube-courses.png' })
  await open(page, 'https://settings.test/')
  await page.getByText('Linear algebra').waitFor()
  await button('Remove')
  await page.getByText('1 approved').waitFor()
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('quota') } })
  await button('Remove')
  await page.getByRole('alert').waitFor()
  await page.getByText('1 approved').waitFor()
  console.log('Local settings, persistence and storage failure checks passed')
} finally {
  await browser.close()
}

/**
 * Real-browser Phase 1 integration check.
 *
 * Loads the built production extension in disposable Chromium profiles, pairs
 * it with a local fake desktop over the real authenticated WebSocket protocol,
 * and exercises blocking, YouTube policy, intervention and release. No real
 * browser profile, account, network service or Windows state is touched.
 */
import assert from 'node:assert/strict'
import { createCipheriv, createHmac, randomBytes } from 'node:crypto'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'
import { WebSocketServer } from 'ws'

const folder = await mkdtemp(join(tmpdir(), 'studyline-integration-'))
const shots = resolve('artifacts/screens')
await mkdir(shots, { recursive: true })
const extension = resolve('dist/extension')
const origin = 'chrome-extension://fieiliejaohjmffbhikigngoicbdellk'
const key = 'a'.repeat(64)
const keyBytes = Buffer.from(key, 'hex')
const listen = '127.0.0.1:49723'
let server, context, popup
const study = {
  version: 1, sessionId: 'os-1', revision: 1, active: true, phase: 'study',
  subject: 'Operating Systems', task: 'Process scheduling', endsAt: null,
  protection: 'strict', blockedDomains: ['kick.com'], approvedVideoIds: ['AAAAAAAAAAA'],
  approvedPlaylistIds: ['PLcourses'], youtubeStudyMode: true
}
let state = study
let exits = 0

function desktop() {
  server = new WebSocketServer({
    host: '127.0.0.1', port: 49723, maxPayload: 256,
    verifyClient: ({ origin: source, req }) => source === origin && req.headers.host === listen && req.url === '/'
  })
  server.on('connection', socket => {
    const challenge = randomBytes(32).toString('hex')
    let binding
    socket.send(challenge)
    socket.on('message', async bytes => {
      const text = bytes.toString()
      if (!binding) {
        let proof
        try { proof = JSON.parse(text) } catch { return socket.terminate() }
        const expected = createHmac('sha256', Buffer.from(key)).update(challenge + proof.nonce).digest('hex')
        if (expected !== proof.mac) return socket.terminate()
        binding = challenge + proof.nonce
        socket.studylineBinding = binding
        publish()
        return
      }
      let command
      try { command = JSON.parse(text) } catch { return socket.terminate() }
      if (command.command === 'exit' && command.sessionId === state.sessionId) {
        exits++
        socket.send('exit:ok')
      }
    })
  })
  return new Promise(resolveReady => server.on('listening', resolveReady))
}
function publish() {
  if (!server || !server.clients.size) return
  const now = Date.now()
  const payload = JSON.stringify({
    state: { ...state, revision: ++state.revision }, expires: now + 45_000,
    clean: {
      hideRecommendations: true, hideComments: true, hideShorts: true,
      hideLiveChat: true, hideEndScreenSuggestions: true, cleanLectureLayout: true
    }
  })
  for (const socket of server.clients) {
    if (socket.readyState !== 1) continue
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', keyBytes, iv)
    const aad = socket.studylineBinding
    if (!aad) continue
    cipher.setAAD(Buffer.from(aad))
    const body = Buffer.concat([cipher.update(payload), cipher.final(), cipher.getAuthTag()]).toString('base64')
    socket.send(JSON.stringify({ iv: iv.toString('hex'), body }))
  }
}
async function set(next) {
  state = { ...state, ...next }
  publish()
  await delay(400)
}
async function popupPage() {
  popup = await context.newPage()
  await popup.goto(origin + '/popup.html')
  await popup.locator('#status').filter({ hasText: 'Disconnected' }).waitFor({ timeout: 15_000 })
}
async function expectIntervention(page, text) {
  await page.waitForURL(/intervention\.html#study/, { timeout: 15_000 })
  await page.getByText(text).waitFor({ timeout: 15_000 })
}
async function fixture(page) {
  await page.route('**://www.youtube.com/**', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><title>Lecture</title><div id="movie_player" data-video-id="' +
      new URL(route.request().url()).searchParams.get('v') + '"></div>' +
      '<ytd-browse page-subtype="home"><div class="feed">recommendation</div></ytd-browse>'
  }))
  await page.route('**://kick.com/**', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Kick</title><h1>Stream</h1>'
  }))
  await page.route('**://example.org/**', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Notes</title>'
  }))
}

try {
  await desktop()
  context = await chromium.launchPersistentContext(join(folder, 'browser'), {
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-extensions-except=' + extension, '--load-extension=' + extension]
  })
  await popupPage()
  await popup.locator('input').fill(key)
  await popup.getByText('Connect', { exact: true }).click()
  await popup.getByText('On', { exact: true }).waitFor({ timeout: 15_000 })
  await popup.getByText('Strict', { exact: true }).waitFor({ timeout: 15_000 })
  await popup.locator('body').screenshot({ path: join(shots, 'focus-guard-popup.png') })

  const lecture = await context.newPage()
  await fixture(lecture)
  await lecture.goto('https://www.youtube.com/watch?v=AAAAAAAAAAA')
  await lecture.waitForTimeout(1200)
  assert.equal(await lecture.evaluate(() => document.adoptedStyleSheets.length > 0), true, 'Study Mode stylesheet missing')
  assert.equal(new URL(lecture.url()).hostname, 'www.youtube.com', 'Approved lecture was blocked')
  await lecture.screenshot({ path: join(shots, 'focus-guard-lecture.png') })

  const notes = await context.newPage()
  await fixture(notes)
  await notes.goto('https://example.org/notes.pdf')
  assert.equal(new URL(notes.url()).hostname, 'example.org', 'Legitimate context switch was blocked')

  const kick = await context.newPage()
  await fixture(kick)
  await kick.goto('https://kick.com/')
  await expectIntervention(kick, 'Kick is paused during study time.')
  await kick.screenshot({ path: join(shots, 'focus-guard-intervention.png') })
  await kick.getByRole('button', { name: /Return to lecture|Return to study|Open Studyline/ }).click()
  await delay(800)
  const active = context.pages().find(page => page.url().includes('watch?v=AAAAAAAAAAA'))
  assert.ok(active, 'Return action did not reach an approved lecture tab')

  const other = await context.newPage()
  await fixture(other)
  await other.goto('https://www.youtube.com/watch?v=BBBBBBBBBBB')
  await expectIntervention(other, "This video isn’t on your study list.")

  const forged = await context.newPage()
  await fixture(forged)
  await forged.goto('https://www.youtube.com/watch?v=BBBBBBBBBBB&list=PLcourses')
  await expectIntervention(forged, "This video isn’t on your study list.")

  const shorts = await context.newPage()
  await fixture(shorts)
  await shorts.goto('https://www.youtube.com/shorts/AAAAAAAAAAA')
  await expectIntervention(shorts, 'YouTube Shorts are paused during study time.')

  const strict = await context.newPage()
  await fixture(strict)
  await strict.goto('https://kick.com/')
  await expectIntervention(strict, 'Kick is paused during study time.')
  await strict.getByText('Request temporary access').click()
  await strict.getByRole('button', { name: 'Allow temporarily' }).click()
  await strict.getByText('Take a moment').waitFor({ timeout: 10_000 })
  assert.ok(await strict.locator('dialog p').textContent().then(text => /\d\d:\d\d remaining/.test(text ?? '')))
  await strict.screenshot({ path: join(shots, 'focus-guard-strict.png') })

  await set({ active: false, phase: 'paused' })
  const paused = await context.newPage()
  await fixture(paused)
  await paused.goto('https://kick.com/')
  await delay(600)
  assert.equal(new URL(paused.url()).hostname, 'kick.com', 'Protection remained after pause')

  await set({ active: true, phase: 'study' })
  const resumed = await context.newPage()
  await fixture(resumed)
  await resumed.goto('https://kick.com/')
  await expectIntervention(resumed, 'Kick is paused during study time.')

  await set({ protection: 'deep' })
  const deep = await context.newPage()
  await fixture(deep)
  await deep.goto('https://kick.com/')
  await expectIntervention(deep, 'Kick is paused during study time.')
  await deep.getByText('Deep Focus options').click()
  await deep.getByRole('button', { name: 'Emergency exit', exact: true }).click()
  await deep.getByRole('button', { name: 'Confirm emergency exit' }).click()
  await deep.waitForTimeout(600)
  assert.equal(exits, 1, 'Deep Focus exit was not acknowledged by the desktop bridge')

  console.log('Production extension: pair, study mode, context switch, domain, YouTube, Shorts, Strict countdown, pause, resume and Deep Focus exit passed')
} finally {
  await context?.close().catch(() => {})
  server?.close()
  await rm(folder, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 })
}

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const dir = await mkdtemp(join(tmpdir(), 'studyline-blocking-'))
const extension = join(dir, 'extension')
const file = name => join(extension, name)
const hosts = ['http://*/*', 'https://*/*']
const source = 'extension/blocking/tests/'
const shots = 'artifacts/blocking/'
let context, server

async function unpack() {
  await mkdir(extension)
  await mkdir(shots, { recursive: true })
  await writeFile(file('manifest.json'), JSON.stringify({
    name: 'Studyline blocking fixture', version: '1', manifest_version: 3,
    permissions: ['declarativeNetRequestWithHostAccess', 'webRequest', 'storage', 'alarms'],
    host_permissions: hosts,
    web_accessible_resources: [{ resources: ['stop.html'], matches: hosts }],
    background: { service_worker: 'worker.js' }
  }))
  await writeFile(file('stop.html'), '<title>Studyline</title><h1>Blocked during study</h1>')
  await writeFile(file('settings.html'), `<!doctype html><meta charset="utf-8">
    <link rel="stylesheet" href="settings.css">
    <style>@font-face{font-family:Manrope;src:url(manrope.woff2)}body{max-width:480px;margin:20px auto;background:#fdfdfc}</style>
    <body><script src="settings.js"></script></body>`)
  await copyFile('docs/designs/assets/manrope.woff2', file('manrope.woff2'))
  await build({ entryPoints: [source + 'worker.js'], bundle: true, outdir: extension })
  await build({ stdin: { contents: `
    import { show } from './tests/settings'
    import { createBlockedSitesStore } from './settings-store'
    show(createBlockedSitesStore(chrome.storage.local))
  `, resolveDir: 'extension/blocking' }, bundle: true, outfile: file('settings.js'), jsx: 'automatic' })
}

async function serve(pdf) {
  const key = join(dir, 'key')
  const cert = join(dir, 'cert')
  execFileSync(process.env.OPENSSL ?? 'C:/Program Files/Git/usr/bin/openssl.exe',
    ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=localhost'],
    { stdio: 'ignore' })
  server = createServer({ key: await readFile(key), cert: await readFile(cert) }, (req, res) => {
    const kick = 'https://kick.com:' + server.address().port
    if (req.url === '/redirect') res.writeHead(302, { location: kick + '/target?private=1' }).end()
    else if (req.url === '/lesson.pdf') res.writeHead(200, { 'content-type': 'application/pdf' }).end(pdf)
    else if (req.url === '/embed') res.end('<p>Embedded lesson</p>')
    else res.writeHead(200, { 'content-type': 'text/html' }).end(`
      <h1>Lesson</h1><a href="${kick}/link">Link</a><a target="_blank" href="${kick}/new">New</a>
      <iframe src="${kick}/embed"></iframe>`)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return host => 'https://' + host + ':' + server.address().port
}

async function settings(page, root) {
  await page.setViewportSize({ width: 520, height: 820 })
  await page.goto(root + 'settings.html')
  const button = name => page.getByRole('button', { name, exact: true })
  const input = page.getByLabel('Domain', { exact: true })
  await page.getByText('8 domains').waitFor()
  await page.evaluate(() => {
    const local = globalThis.chrome.storage.local
    const original = local.set
    local.set = async () => {
      local.set = original
      throw new Error('Simulated storage failure')
    }
  })
  await button('Remove kick.com').click()
  await page.getByRole('alert').waitFor()
  await button('Remove kick.com').waitFor()
  await button('Retry').click()
  await button('+ kick.com').waitFor()
  await input.fill('bad/path')
  await input.press('Enter')
  await page.getByRole('alert').waitFor()
  await input.fill('Bücher.de.')
  await button('Add').click()
  await button('Remove xn--bcher-kva.de').waitFor()
  await page.reload()
  await button('Remove xn--bcher-kva.de').waitFor()
  await input.fill('TWITCH.tv')
  await input.press('Enter')
  await page.getByText('This domain is already on the list.').waitFor()
  await button('Remove xn--bcher-kva.de').click()
  await input.fill('streams.example')
  await input.press('Enter')
  await button('Remove streams.example').waitFor()
  await input.blur()
  await page.screenshot({ path: shots + 'settings.png', fullPage: true })
  await page.setViewportSize({ width: 320, height: 640 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  while (await page.getByRole('button', { name: /^Remove / }).count()) {
    await page.getByRole('button', { name: /^Remove / }).first().click()
    await page.locator('fieldset:enabled').waitFor()
  }
  await page.getByText(/No sites blocked/).waitFor()
  await button('+ kick.com').click()
  await page.getByText('1 domain', { exact: true }).waitFor()
  await button('Restore defaults').click()
  await page.getByText('8 domains').waitFor()
  console.log('Settings, save retry, validation, local persistence, empty state and restore passed')
}

try {
  await unpack()
  context = await chromium.launchPersistentContext(join(dir, 'profile'), {
    channel: 'chromium', ignoreDefaultArgs: ['--mute-audio'], executablePath: process.env.CHROMIUM_PATH, ignoreHTTPSErrors: true,
    args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension,
      '--no-proxy-server', '--host-resolver-rules=MAP * 127.0.0.1', '--autoplay-policy=no-user-gesture-required']
  })
  context.setDefaultTimeout(6000)
  let worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  const root = worker.url().replace(/worker.js$/, '')
  const stop = root + 'stop.html#study'
  const change = patch => worker.evaluate(value => globalThis.change(value), patch)
  const rules = () => worker.evaluate(() => globalThis.chrome.declarativeNetRequest.getSessionRules())
  const page = context.pages()[0]
  await page.setContent('<h1>Study notes</h1>')
  const site = await serve(await page.pdf())
  console.log('Chromium', context.browser().version())
  await settings(page, root)
  const kick = site('kick.com')
  const edu = site('school.test')
  const twitch = site('twitch.tv')
  const playing = await context.newPage()
  await playing.goto(twitch)
  await playing.bringToFront()
  await playing.evaluate(async () => {
    const audio = new AudioContext()
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    gain.gain.value = 0.01
    tone.connect(gain).connect(audio.destination)
    tone.start()
    globalThis.tone = tone
    await audio.resume()
  })
  await worker.evaluate(async () => {
    for (let i = 0; i < 120; i++) {
      if ((await globalThis.chrome.tabs.query({ audible: true })).length) return
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    throw Error('Expected an audible tab')
  })
  await page.goto(kick + '/old')
  await page.goto(edu)
  await change({})
  await playing.waitForURL(stop)
  await playing.waitForTimeout(2500)
  assert.equal(await worker.evaluate(async () => (await globalThis.chrome.tabs.query({ audible: true })).length), 0)
  assert.equal(await worker.evaluate(async () => (await globalThis.chrome.tabs.query({ muted: true })).length), 0)
  await page.goBack()
  await page.waitForURL(stop)
  for (const host of ['kick.com', 'www.kick.com', 'kick.com.', 'twitch.tv']) {
    await page.goto(site(host) + '/stream?secret=1#private')
    assert.equal(page.url(), stop)
  }
  for (const host of ['notkick.com', 'mykick.com', 'youtube.com', 'school.test']) {
    await page.goto(site(host) + '/?q=kick.com')
    await page.getByText('Lesson', { exact: true }).waitFor()
  }
  await page.frameLocator('iframe').getByText('Embedded lesson').waitFor()
  const opened = context.waitForEvent('page')
  await page.getByText('New', { exact: true }).click()
  const popup = await opened
  await popup.waitForURL(stop)
  await popup.close()
  await page.getByText('Link', { exact: true }).click()
  await page.waitForURL(stop)
  await page.goto(edu + '/lesson.pdf')
  assert.equal(await page.evaluate(() => document.contentType), 'application/pdf')
  await page.bringToFront()
  const tabId = await worker.evaluate(async () => (await globalThis.chrome.tabs.query({ active: true }))[0].id)
  const read = () => worker.evaluate(id => globalThis.guard.getContext(id), tabId)
  await page.goto(kick + '/test?q=1#private')
  assert.equal(page.url(), stop)
  assert.equal((await read())?.url, kick + '/test?q=1#private')
  await page.goto(edu + '/redirect')
  assert.equal(page.url(), stop)
  console.log('Audio, history, direct, subdomain, link, popup, redirect, PDF, iframe and lookalikes passed')

  const allow = value => worker.evaluate(ctx => globalThis.guard.allowTemporary(ctx, Date.now() + 3000), value)
  const block = await read()
  assert.equal(block?.url, kick + '/target?private=1')
  assert.equal(await allow({ ...block, sessionId: 'B' }), false)
  assert.equal(await allow({ ...block, url: kick + '/forged' }), false)
  assert.equal(await allow(block), true)
  await page.waitForURL(block.url)
  await playing.goto(kick)
  assert.equal(playing.url(), stop)
  await page.waitForURL(stop)
  assert.equal((await rules()).length, 1)
  assert.equal(await allow(block), false)
  assert.equal(JSON.stringify(await worker.evaluate(() => globalThis.chrome.storage.local.get())).includes('private'), false)
  console.log('Private redirect context, temporary access, expiry and replay rejection passed')

  for (const patch of [{ phase: 'paused' }, { phase: 'break' }, { active: false }, { blockedDomains: [] }]) {
    await change(patch)
    assert.deepEqual(await rules(), [])
    assert.equal(await read(), null)
    await page.goto(kick)
    assert.equal(page.url(), kick + '/')
    await change({})
    await page.waitForURL(stop)
  }
  await change({ blockedDomains: ['school.test', 'SCHOOL.TEST.'] })
  await page.goto(kick)
  await page.goto(edu)
  assert.equal(page.url(), stop)
  const beforeSwitch = await read()
  assert.ok(beforeSwitch)
  assert.equal(await allow(beforeSwitch), true)
  await page.waitForURL(edu + '/')
  await change({ sessionId: 'B', blockedDomains: ['school.test'] })
  await page.waitForURL(stop)
  assert.equal(await allow(beforeSwitch), false)
  await change({ sessionId: 'C', blockedDomains: ['school.test'] })
  assert.equal(await read(), null)
  await page.goto(edu + '/lesson')
  const saved = await read()
  assert.equal(saved?.sessionId, 'C')
  const boot = await worker.evaluate(() => globalThis.boot)
  assert.equal(await worker.evaluate(() => globalThis.failures), 0)
  const cdp = await context.newCDPSession(page)
  await cdp.send('ServiceWorker.enable')
  await cdp.send('ServiceWorker.stopAllWorkers')
  const restarted = await page.evaluate(() => globalThis.chrome.runtime.sendMessage('wake'))
  assert.ok(restarted && restarted !== boot, 'Expected a new worker instance')
  worker = context.serviceWorkers()[0]
  assert.equal(await worker.evaluate(() => globalThis.boot), restarted)
  assert.deepEqual(await read(), saved)
  await cdp.detach()
  console.log('Service worker restart preserved current intervention context')
  await change({ phase: 'idle', sessionId: null })
  assert.deepEqual(await worker.evaluate(() => globalThis.chrome.storage.session.getKeys()), ['fixture'])
  await change({})
  assert.equal(await worker.evaluate(() => globalThis.failures), 0)
  const failRuleChange = async operation => assert.rejects(worker.evaluate(async action => {
    const api = globalThis.chrome.declarativeNetRequest
    const original = api.updateSessionRules
    api.updateSessionRules = async () => { throw new Error('simulated rule failure') }
    try {
      if (action === 'revoke') await globalThis.guard.revokeTemporary()
      else await globalThis.change({ active: false })
    } finally {
      api.updateSessionRules = original
    }
  }, operation), /simulated rule failure/)
  await failRuleChange('disable')
  assert.equal(await worker.evaluate(() => globalThis.failures), 1)
  await change({ active: false })
  assert.deepEqual(await rules(), [])
  await change({})
  await page.goto(kick)
  const current = await read()
  assert.equal(await worker.evaluate(ctx => globalThis.guard.allowTemporary(ctx, Date.now() + 60000), current), true)
  await page.waitForURL(kick + '/')
  await failRuleChange('revoke')
  await change({})
  await page.waitForURL(stop)
  assert.equal((await rules()).length, 1)
  await worker.evaluate(async () => {
    const api = globalThis.chrome.declarativeNetRequest
    await api.updateSessionRules({ addRules: [{ id: 99, action: { type: 'block' },
      condition: { requestDomains: ['unrelated.test'], resourceTypes: ['main_frame'] } }] })
    await globalThis.guard.dispose()
  })
  assert.deepEqual((await rules()).map(rule => rule.id), [99])
  await worker.evaluate(() => globalThis.chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [99] }))
  assert.deepEqual(await rules(), [])
  assert.deepEqual(await worker.evaluate(() => globalThis.chrome.declarativeNetRequest.getDynamicRules()), [])
  assert.deepEqual(await worker.evaluate(() => globalThis.chrome.alarms.getAll()), [])
  assert.equal(await worker.evaluate(() => {
    const { alarms, tabs, webRequest } = globalThis.chrome
    return [alarms.onAlarm, tabs.onUpdated, tabs.onRemoved, webRequest.onBeforeRedirect]
      .some(event => event.hasListeners())
  }), false)
  assert.equal(await worker.evaluate(() => globalThis.failures), 2)
  await page.goto(kick)
  assert.equal(page.url(), kick + '/')
  console.log('Pause, break, disable, resume, list edits, session changes and cleanup passed')
} finally {
  await context?.close()
  server?.close()
  await rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 })
}

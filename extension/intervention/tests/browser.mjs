import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const out = resolve('artifacts/intervention')
await mkdir(out, { recursive: true })
await build({
  entryPoints: ['extension/intervention/tests/tabs.mjs'], bundle: true,
  outfile: out + '/tabs.mjs', platform: 'node', format: 'esm'
})
const { checkTabs } = await import(pathToFileURL(out + '/tabs.mjs').href)
await build({
  entryPoints: ['extension/intervention/tests/fixture.ts'], bundle: true,
  outfile: out + '/fixture.js', loader: { '.svg': 'file', '.woff2': 'file' }
})
await writeFile(out + '/index.html', `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="fixture.css"><title>Studyline</title>
<div id="root"></div><script src="fixture.js"></script></html>`)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const context = await browser.newContext({ offline: true })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(4000)
  const file = pathToFileURL(out + '/index.html').href
  await page.goto(file)
  const mount = (...args) => page.evaluate(args => window.mount(...args), args)
  const visible = text => page.getByText(text, { exact: true }).waitFor()
  const press = key => page.keyboard.press(key)
  const last = () => page.evaluate(() => window.events.at(-1))
  const emit = kind => page.evaluate(kind => window.emit({ kind }), kind)
  const fits = async () => {
    const [w,h] = await page.evaluate(() => [document.documentElement.scrollWidth,document.documentElement.scrollHeight])
    assert.ok(w <= page.viewportSize().width && h <= page.viewportSize().height, [w,h].join('x'))
  }
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => [...document.fonts].some(f=>f.family==="Manrope"&&f.status==="loaded")))
  for (const [width,height] of [[1920,1080],[1366,768],[1024,768],[800,600],[390,844]]) {
    await page.setViewportSize({width,height})
    await mount({ endsAt: Date.now() + 1938000 })
    await page.screenshot({path: out + '/' + width + '.png'})
    await fits()
  }
  for (const [reason, copy] of Object.entries({
    'blocked-domain': 'Kick is paused', 'youtube-unapproved': 'study list',
    'youtube-shorts': 'YouTube Shorts', 'youtube-live': 'Livestreams', 'youtube-feed': 'YouTube feed'
  })) {
    await mount({}, {reason})
    assert.ok((await page.locator('section p').innerText()).includes(copy))
  }
  await mount({subject: 'A'.repeat(150), task: '<img src=x onerror=alert()>'.repeat(12)})
  assert.equal(await page.locator('img').count(), 0)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await mount({subject:'', task:'', endsAt:null}, {}, {resource:'missing'})
  await visible('Open Studyline')
  assert.equal(await page.locator('.timer').isVisible(), false)
  await mount({endsAt:null}, {}, {elapsedMs: 65000})
  await visible('01:05')
  await visible('01:06')
  await press('Enter')
  assert.equal(await last(), 'return')
  await press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Return to lecture')
  await press('Tab')
  await press('Enter')
  await visible('Saved for later')
  await page.waitForFunction(() => window.events.length === 2)
  assert.equal(await last(), 'return')
  assert.deepEqual(await page.evaluate(() => window.later.list()), ['https://kick.com/channel'])
  await press('Tab')
  await press('Enter')
  await visible('00:15 remaining')
  await emit('reason')
  await page.keyboard.type('Class notes')
  await press('Tab')
  await press('Tab')
  await press('Enter')
  assert.equal(await last(), 'Class notes')
  await emit('confirm')
  await visible('Allow temporarily')
  await press('Escape')
  await page.locator('dialog').waitFor({state:'hidden'})
  assert.equal(await last(), 'cancel')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Request temporary access')
  for (const protection of ['gentle','deep']) {
    await mount({protection})
    await page.locator('.secondary .quiet').click()
    await visible(protection === 'deep' ? 'Emergency exit' : 'Continue')
    await page.locator('dialog .quiet').click()
    assert.equal(await last(), protection)
    if (protection === 'deep') {
      await emit('emergency')
      await visible('Confirm emergency exit')
    }
    await press('Escape')
  }
  await mount({}, {}, {connected:false})
  await visible('Studyline is disconnected.')
  for (const session of [{active:false}, {phase:'break'}, {phase:'paused'}, {sessionId:'next'}, {phase:'idle'}]) {
    await mount(session)
    assert.equal(await page.locator('.secondary').isVisible(), false)
    await visible('Open Studyline')
  }
  await mount({endsAt:Date.now()+700})
  await page.locator('.secondary .quiet').click()
  await visible('Your study session has ended.')
  assert.equal(await page.locator('dialog').isVisible(), false)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(() => window.mount({}, {}, {
    async returnToStudy(){ throw Error('internal') }, async saveForLater(){ throw Error('internal') }
  }))
  assert.equal(await page.locator('.primary').evaluate(e => getComputedStyle(e).transitionDuration), '0s')
  await page.locator('.primary').click()
  await visible('Couldn’t return. Open Studyline or try again.')
  await page.locator('.save').click()
  await visible('Couldn’t save this page. Please try again.')
  await page.evaluate(() => {
    window.dispose()
    const timers = new Set()
    const start = window.setInterval, stop = window.clearInterval
    window.setInterval = (...args) => { const id = start(...args); timers.add(id); return id }
    window.clearInterval = id => { timers.delete(id); stop(id) }
    for (let i=0; i<100; i++) window.mount()
    if (timers.size !== 1 || window.subscribers.size !== 1) throw Error('duplicate timers or subscriptions')
    window.dispose()
    if (timers.size || window.subscribers.size) throw Error('leak')
    window.events.length = 0
  })
  await press('Enter')
  assert.equal(await last(), undefined)
  const hidpi = await browser.newPage({viewport:{width:800,height:600}, deviceScaleFactor:2, offline:true})
  await hidpi.goto(file)
  await hidpi.evaluate(() => document.fonts.ready)
  assert.ok(await hidpi.evaluate(() => devicePixelRatio === 2 && document.documentElement.scrollHeight <= innerHeight))
  await hidpi.locator('.save').click()
  await hidpi.getByText('Saved for later',{exact:true}).waitFor()
  await hidpi.evaluate(() => window.dispose())
  await hidpi.waitForTimeout(850)
  assert.deepEqual(await hidpi.evaluate(() => window.events), [])
  await hidpi.close()
  await checkTabs(context, page)
  assert.deepEqual(errors, [])
  console.log('Intervention states, keyboard, layouts, failures and cleanup passed.')
} finally {
  await browser.close()
}

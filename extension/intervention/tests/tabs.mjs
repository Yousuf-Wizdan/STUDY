import assert from 'node:assert/strict'
import { createReturnAdapter } from '../adapters.ts'

// Real Chromium pages, with Playwright standing in for the MV3 tabs/windows ports.
export async function checkTabs(context, guard) {
  const url = 'https://study.example/lecture'
  const audio = Buffer.alloc(44 + 8000 * 10, 128)
  audio.write('RIFF')
  audio.writeUInt32LE(audio.length - 8, 4)
  audio.write('WAVEfmt ', 8)
  audio.writeUInt32LE(16, 16)
  audio.writeUInt16LE(1, 20)
  audio.writeUInt16LE(1, 22)
  audio.writeUInt32LE(8000, 24)
  audio.writeUInt32LE(8000, 28)
  audio.writeUInt16LE(1, 32)
  audio.writeUInt16LE(8, 34)
  audio.write('data', 36)
  audio.writeUInt32LE(audio.length - 44, 40)
  await context.route(url, route => route.fulfill({
    contentType: 'text/html', body: '<video preload="auto" src="data:audio/wav;base64,' + audio.toString('base64') + '"></video>'
  }))
  const lecture = await context.newPage()
  await lecture.goto(url)
  await lecture.waitForFunction(() => document.querySelector('video').readyState >= 2)
  await lecture.evaluate(() => { document.querySelector('video').currentTime = 5 })
  await lecture.waitForFunction(() => !document.querySelector('video').seeking)
  let focused = 0
  const go = createReturnAdapter({tabId:0, url:'https://kick.com/'}, {
    resource: () => ({url}), approved: current => current === url,
    tabs: {
      query: async () => context.pages().map((page,id) => ({ id, windowId:1, url:page.url() })),
      async update(id, changes) {
        assert.deepEqual(changes, {active:true})
        await context.pages()[id].bringToFront()
        return {windowId:1}
      },
      async create() { throw Error('unexpected new tab') }
    },
    windows: { async update(id) { assert.equal(id,1); focused++ } },
    async focusStudyline() { throw Error('unexpected fallback') }
  })
  await guard.exposeFunction('go', go)
  await guard.evaluate(() => window.mount({}, {}, {returnToStudy:window.go}))
  for (let i=0; i<2; i++) {
    await guard.bringToFront()
    await guard.locator('.primary').click()
    await lecture.waitForFunction(() => document.hasFocus())
    assert.equal(await lecture.evaluate(() => document.querySelector('video').currentTime), 5)
  }
  assert.equal(focused,2)
  assert.equal(context.pages().length,2)
  console.log('Real lecture tab reused twice with playback position intact.')
}

import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const fixture = fileURLToPath(new URL('./lecture.html', import.meta.url))
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../index.ts', import.meta.url))],
  bundle: true, write: false, globalName: 'youtubeClean',
})
const channel = process.argv[2] ?? 'chrome'
const browser = await chromium.launch({ channel })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 860 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => route.fulfill({ path: fixture }))
  const study = { active: true, phase: 'study', youtubeStudyMode: true }
  const mount = (state = study, settings) => page.evaluate(([state, settings]) => {
    window.dispose = window.youtubeClean.mountYouTubeClean(document, state, { settings })
  }, [state, settings])
  const visible = async (expected, ...selectors) => {
    for (const selector of selectors) {
      const element = page.locator(selector)
      assert.equal(await element.count(), 1, selector)
      assert.equal(await element.isVisible(), expected, selector)
    }
  }
  const load = async url => {
    await page.goto(url)
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
  }
  await load('https://www.youtube.com.example/watch?v=lesson')
  await mount()
  await visible(true, '#comments', 'yt-lockup-view-model')
  await load('https://www.youtube.com/watch?v=lesson')
  await checkIsolatedWorld(page, study)
  const initial = await page.content()
  const distractions = [
    '#comments', 'ytd-live-chat-frame', 'yt-lockup-view-model', 'ytd-compact-video-renderer',
    'ytd-reel-shelf-renderer', 'a[href="/shorts"]', 'a[href="/feed/trending"]', 'a[href="/feed/explore"]',
    'ytd-notification-topbar-button-renderer', 'ytd-shelf-renderer', '.ytp-ce-video',
    'a[title="Shorts"]', 'ytd-guide-section-renderer',
    '.ytp-videowall-still', '.ytp-autonav-endscreen-upnext-container',
  ]
  await visible(true, ...distractions)
  const width = () => page.locator('video').evaluate(el => el.offsetWidth)
  const originalWidth = await width()
  await page.locator('textarea').fill('My draft')
  await page.evaluate(async () => {
    const video = document.querySelector('video')
    const canvas = document.createElement('canvas')
    video.srcObject = canvas.captureStream(10)
    canvas.getContext('2d').fillRect(0, 0, 100, 100)
    await video.play()
  })
  await mount()
  await visible(false, ...distractions)
  await visible(true, 'video', '.ytp-subtitles-button', '.ytp-settings-button', '.ytp-caption-segment',
    '.ytp-size-button', '.ytp-fullscreen-button', '.video-ads', '#below h1', 'nav button')
  assert.ok(await width() > originalWidth)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const box = await page.locator('video').boundingBox()
  assert.ok(Math.abs(box.x + box.width / 2 - 680) < 1)
  await page.locator('summary').focus()
  await page.keyboard.press('Enter')
  await visible(true, 'a[href="/notes"]', 'button:text("Transcript")', 'button:text("Chapters")')
  await page.evaluate(() => {
    for (const id of ['description', 'player-ads']) {
      const card = document.createElement('yt-lockup-view-model')
      card.textContent = id
      document.getElementById(id).append(card)
    }
  })
  await visible(true, '#description yt-lockup-view-model', '#player-ads yt-lockup-view-model')
  await page.locator(':is(#description, #player-ads) yt-lockup-view-model').evaluateAll(cards => cards.forEach(card => card.remove()))
  await page.locator('summary').click()
  await page.locator('#panels').evaluate(panels => {
    const transcript = document.createElement('ytd-engagement-panel-section-list-renderer')
    transcript.setAttribute('visibility', 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED')
    transcript.setAttribute('target-id', 'PAmodern_transcript_view')
    transcript.textContent = 'Transcript text'
    panels.append(transcript)
  })
  await visible(true, '[target-id="PAmodern_transcript_view"]')
  assert.equal(await width(), originalWidth)
  await page.locator('#panels').evaluate(el => el.replaceChildren())

  await page.evaluate(() => document.querySelector('#movie_player').classList.add('ad-showing'))
  await visible(true, '.ytp-ce-video', '.ytp-videowall-still')
  await page.evaluate(() => document.querySelector('#movie_player').classList.remove('ad-showing'))
  await page.locator('ytd-watch-flexy').evaluate(el => el.toggleAttribute('theater'))
  assert.equal(await width(), originalWidth)
  await page.locator('ytd-watch-flexy').evaluate(el => el.toggleAttribute('theater'))
  await page.evaluate(() => document.querySelector('#movie_player').requestFullscreen())
  await visible(true, 'video', '.ytp-fullscreen-button')
  await page.evaluate(() => document.exitFullscreen())
  await page.setViewportSize({ width: 390, height: 760 })
  assert.ok(await width() <= 390)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1360, height: 860 })
  await page.locator('#playlist').evaluate(el => { el.hidden = false })
  assert.equal(await width(), originalWidth)
  await page.getByRole('link', { name: 'Next lesson' }).focus()
  await page.evaluate(() => {
    history.pushState({}, '', document.activeElement.href)
    document.querySelector('#related').appendChild(document.createElement('yt-lockup-view-model')).textContent = 'New'
  })
  await visible(false, 'yt-lockup-view-model:text-is("New")')
  await visible(true, '#playlist a')
  await page.goBack()
  await page.goForward()
  assert.match(page.url(), /watch\?v=next/)
  assert.equal(await page.locator('video').evaluate(v => !v.paused && v.controls), true)
  await page.evaluate(() => {
    document.querySelector('#related').lastChild.remove()
    document.querySelector('#playlist').hidden = true
    window.dispose()
    window.dispose()
  })
  await visible(true, ...distractions)
  assert.equal(await page.locator('textarea').inputValue(), 'My draft')
  assert.equal(await page.content(), initial)

  for (const [name, selector] of Object.entries({
    hideRecommendations: 'yt-lockup-view-model', hideComments: '#comments',
    hideShorts: 'a[href="/shorts"]', hideLiveChat: 'ytd-live-chat-frame',
    hideEndScreenSuggestions: '.ytp-videowall-still',
  })) {
    await mount(study, { [name]: false })
    await visible(true, selector)
  }
  await mount(study, { cleanLectureLayout: false })
  assert.equal(await width(), originalWidth)
  await visible(false, ...distractions)
  for (const change of [{ active: false }, { phase: 'break' }, { phase: 'paused' }, { phase: 'idle' }, { youtubeStudyMode: false }]) {
    await mount()
    await mount({ ...study, ...change })
    await visible(true, ...distractions)
    assert.equal(await page.content(), initial)
  }

  await page.evaluate(state => {
    window.returns = 0
    window.dispose = window.youtubeClean.mountYouTubeClean(document, state, {
      returnToLecture: async () => {
        if (++window.returns === 1) throw Error('Offline')
      },
    })
    window.navigate = () => {
      document.querySelector('ytd-browse').hidden = location.pathname !== '/'
      document.querySelector('ytd-watch-flexy').hidden = location.pathname === '/'
      document.dispatchEvent(new Event('yt-navigate-finish'))
    }
    window.addEventListener('popstate', window.navigate)
    history.pushState({}, '', '/')
    window.navigate()
  }, study)
  await visible(false, '#feed')
  await visible(true, 'ytd-ad-slot-renderer', '#studyline-youtube-home')
  await page.evaluate(() => {
    document.documentElement.setAttribute('dark', '')
    const home = document.querySelector('ytd-browse')
    const replacement = home.cloneNode(true)
    replacement.querySelector('#studyline-youtube-home').remove()
    home.replaceWith(replacement)
    document.dispatchEvent(new Event('yt-page-data-updated'))
  })
  await visible(true, 'ytd-browse #studyline-youtube-home')
  const button = page.getByRole('button', { name: 'Return to lecture' })
  await button.focus()
  await page.keyboard.press('Enter')
  assert.match(await page.getByRole('status').innerText(), /Try again/)
  await button.click()
  assert.equal(await page.evaluate(() => window.returns), 2)
  await page.goBack()
  await visible(false, '#studyline-youtube-home', '#comments')
  await page.goForward()
  await visible(true, '#studyline-youtube-home')
  await page.evaluate(() => {
    const button = document.querySelector('#studyline-youtube-home button')
    window.dispose()
    button.click()
  })
  assert.equal(await page.evaluate(() => window.returns), 2)
  await visible(true, '#feed')
  await mount()
  assert.equal(await button.count(), 0)
  await mount(study, { hideRecommendations: false })
  await visible(true, '#feed')
  assert.equal(await page.locator('#studyline-youtube-home').count(), 0)
  await page.evaluate(() => window.dispose())
  await checkLifecycle(page, study)
  assert.deepEqual(errors, [])
  console.log(channel, browser.version(), 'lecture, playlist, navigation, settings and restoration passed')
} finally {
  await browser.close()
}

async function checkIsolatedWorld(page, study) {
  const client = await page.context().newCDPSession(page)
  const { frameTree } = await client.send('Page.getFrameTree')
  const { executionContextId } = await client.send('Page.createIsolatedWorld', {
    frameId: frameTree.frame.id, worldName: 'Studyline test',
  })
  const run = async expression => {
    const { exceptionDetails } = await client.send('Runtime.evaluate', { contextId: executionContextId, expression })
    assert.equal(exceptionDetails, undefined)
  }
  await run(bundle.outputFiles[0].text + '\nconst dispose = youtubeClean.mountYouTubeClean(document, ' + JSON.stringify(study) + ')')
  assert.equal(await page.locator('#comments').isVisible(), false)
  await run('dispose()')
  assert.equal(await page.locator('#comments').isVisible(), true)
  await client.detach()
}

async function checkLifecycle(page, study) {
  const client = await page.context().newCDPSession(page)
  const countListeners = async () => {
    const { result, exceptionDetails } = await client.send('Runtime.evaluate', {
      expression: '[window, document].flatMap(el => Object.values(getEventListeners(el)).flat()).length',
      includeCommandLineAPI: true,
    })
    assert.equal(exceptionDetails, undefined)
    return result.value
  }
  const baseline = await countListeners()
  const stats = await page.evaluate(async state => {
    const counts = { observers: 0, callbacks: 0, timers: 0, hidden: 0 }
    window.MutationObserver = class extends MutationObserver {
      constructor(callback) {
        counts.observers++
        super((...args) => {
          counts.callbacks++
          callback(...args)
        })
      }
    }
    for (const method of ['setTimeout', 'setInterval']) {
      const schedule = window[method]
      window[method] = (...args) => {
        counts.timers++
        return schedule(...args)
      }
    }
    const original = new CSSStyleSheet()
    document.adoptedStyleSheets.push(original)
    const home = document.querySelector('ytd-browse')
    const mount = () => window.youtubeClean.mountYouTubeClean(document, state)
    for (let cycle = 0; cycle < 50; cycle++) {
      const stale = mount()
      const dispose = mount()
      stale()
      const items = Array.from({ length: 20 }, () => {
        const item = document.createElement('ytd-rich-item-renderer')
        item.textContent = 'Suggestion'
        home.append(item)
        return item
      })
      await Promise.resolve()
      counts.hidden += items.filter(item => !item.offsetWidth).length
      dispose()
      if (!items.every(item => item.offsetWidth > 0)) throw Error('Content still hidden')
      items.forEach(item => item.remove())
    }
    if (document.adoptedStyleSheets.length !== 1 || document.adoptedStyleSheets[0] !== original) {
      throw Error('Stylesheet ownership changed')
    }
    return counts
  }, study)
  assert.deepEqual(stats, { observers: 0, callbacks: 0, timers: 0, hidden: 1000 })
  assert.equal(await countListeners(), baseline)
  assert.equal(await page.locator('#studyline-youtube-home').count(), 0)
  console.log('50 paired mounts, no net new document/window listeners', stats)
}

import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const dir = await mkdtemp(join(tmpdir(), 'studyline-unlock-'))
const bundle = await build({entryPoints:['extension/unlock/index.ts'], bundle:true,
  globalName:'unlock', write:false, platform:'browser'})
const css = await readFile('extension/unlock/unlock.css', 'utf8')
const font = await readFile('docs/designs/assets/manrope.woff2', 'base64')
const file = join(dir, 'unlock.html')
await writeFile(file, `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font});font-weight:200 1000}
body{display:grid;place-items:center;min-height:100vh;margin:0;background:#fdfdfc}
main{width:min(460px,92vw)}${css}</style><main></main>
<script>${bundle.outputFiles[0].text}</script><script>
const state={sessionId:'math',phase:'study',active:true,endsAt:null,protection:location.search.slice(1)}
const target={sessionId:'math',url:'https://kick.com/',reason:'blocked-domain',tabId:10}
let alarm
window.reads=0
const controller=unlock.createUnlockController({
  state:()=>state,
  storage:{
    async get(key){window.reads++;return {[key]:JSON.parse(sessionStorage.getItem(key)??'null')??undefined}},
    async set(data){for(const [key,value] of Object.entries(data))sessionStorage.setItem(key,JSON.stringify(value))},
    async remove(key){sessionStorage.removeItem(key)}
  },
  async schedule(at){clearTimeout(alarm);if(at)alarm=setTimeout(()=>controller.reconcile(),at-Date.now())},
  async recheck(){window.rechecked=true;window.playback?.pause()},
  async exitProtection(){state.active=false;return true}
})
function openPanel(){
  window.closePanel=unlock.mountUnlock(document.querySelector('main'),target,controller,{
    async resumeDestination(){window.resumed=true},
    async returnToStudy(){window.returned=true}
  })
}
Object.assign(window,{controller,state,target,openPanel})
openPanel()
</script>`)
const context = await chromium.launchPersistentContext(join(dir,'profile'), {
  executablePath:process.env.CHROMIUM, offline:true, viewport:{width:560,height:520}
})
try {
  const page = context.pages()[0]
  const errors = []
  page.on('pageerror', err => errors.push(err))
  const click = name => page.getByRole('button',{name,exact:true}).click()
  const shot = async name => {
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:'extension/unlock/screens/'+name+'.png'})
  }
  const open = async mode => {
    await page.goto(pathToFileURL(file).href+'?'+mode)
    await page.getByRole('heading').waitFor()
  }
  await open('gentle')
  await shot('gentle')
  await click('Allow for 5 minutes')
  await page.waitForFunction(()=>window.resumed)
  // Simulate the host's enforcement hook on session expiry during playback.
  await page.evaluate(async () => {
    const video = document.createElement('video')
    const canvas = document.createElement('canvas')
    video.srcObject = canvas.captureStream(10)
    video.muted = true
    window.playback = video
    canvas.getContext('2d').fillRect(0,0,100,100)
    await video.play()
    window.state.endsAt = Date.now() + 1000
    await window.controller.reconcile()
  })
  assert.equal(await page.evaluate(()=>window.playback.paused),false)
  await page.waitForFunction(()=>window.rechecked && window.playback.paused)
  assert.equal(await page.evaluate(()=>sessionStorage.length),0)
  await open('deep')
  await shot('deep')
  await click('Emergency exit')
  await click('Keep protection on')
  await click('Emergency exit')
  await click('End protection now')
  await page.waitForFunction(()=>window.resumed && !window.state.active)
  await open('strict')
  await click('Start 30-second wait')
  await click('Return to study')
  await page.waitForFunction(()=>window.returned)
  await page.reload()
  await click('Start 30-second wait')
  await page.getByRole('timer').waitFor()
  const count=await page.evaluate(()=>{window.closePanel();return window.reads})
  await page.waitForTimeout(1200)
  assert.equal(await page.evaluate(()=>window.reads),count)
  await page.evaluate(()=>window.openPanel())
  await click('Cancel request')
  await page.getByText('Request cancelled').waitFor()
  const started=Date.now()
  await click('Start 30-second wait')
  await page.getByText('00:24').waitFor()
  await shot('strict')
  await page.reload()
  await page.getByRole('timer').waitFor()
  await page.evaluate(()=>{window.closePanel();window.openPanel()})
  await page.getByRole('timer').waitFor()
  const input=page.getByRole('textbox')
  await input.waitFor()
  const elapsed=Date.now()-started
  assert.ok(elapsed>=30000 && elapsed<35000, String(elapsed))
  await shot('reason')
  await page.setViewportSize({width:320,height:600})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await input.fill('   ')
  assert.ok(await page.getByText('Allow for 5 minutes').isDisabled())
  await input.fill('Look up a reference')
  await click('Allow for 5 minutes')
  await page.waitForFunction(()=>window.resumed)
  assert.ok(await page.evaluate(()=>window.controller.hasException(window.target)))
  assert.ok(!await page.evaluate(()=>JSON.stringify(sessionStorage).includes('Look up')))
  await page.evaluate(()=>window.closePanel())
  assert.equal(await page.locator('main *').count(),0)
  if (process.argv.includes('--expiry')) {
    await page.waitForFunction(()=>window.rechecked,undefined,{timeout:310000})
    assert.equal(await page.evaluate(()=>window.controller.hasException(window.target)),false)
  }
  await page.evaluate(()=>window.controller.endSession())
  assert.equal(await page.evaluate(()=>sessionStorage.length),0)
  assert.deepEqual(errors,[])
  console.log('Chromium unlock passed, elapsed ms',elapsed)
} finally {
  await context.close()
  await rm(dir,{recursive:true,force:true})
}

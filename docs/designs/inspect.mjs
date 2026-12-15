import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1200,height:1000}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const file=pathToFileURL(resolve('docs/designs/Studyline.html')).href
  const names=['Drift','Folio','Tempo','Mochi','Summit']
  for(const [i,name] of names.entries()){
    await page.goto(file)
    await page.keyboard.press(String(i+1))
    await page.evaluate(()=>document.fonts.ready)
    const article=page.locator('.screen')
    assert.equal(await article.getAttribute('aria-label'),name+' design')
    await article.screenshot({path:'docs/designs/'+name+'.png'})
    await page.locator('.screen [data-action=pause]').click({timeout:2500})
    await page.waitForFunction(()=>document.querySelector('.clock')?.textContent.endsWith('19'),null,{timeout:2700})
    await page.locator('.screen [data-action=pause]').click()
    await page.locator('.screen [data-action=focus]').first().click()
    assert.equal(await page.locator('.quiet').count(),1)
    await page.keyboard.press('Escape')
    await page.locator('.screen [data-action=select2]').last().click()
    assert.equal(await page.locator('.clock').textContent(),[2,4].includes(i)?'00:00:00':'00:00')
    await page.locator('.screen [data-action=pause]').click()
    await page.locator('.screen [data-action=next]').click()
    await page.locator('.screen [data-action=next]').click()
    assert.match(await page.locator('.clock').textContent(),/23:2\d|23:19/)
    assert.equal(await page.locator('.screen [data-action=pause]').getAttribute('aria-label'),'Pause')
    const task=page.locator('button[data-action=check1]')
    if(!await task.count())await page.locator('[data-action=plan]').first().click()
    await task.click()
    assert.equal(await task.getAttribute('aria-label'),'Reopen Virtual memory')
    await page.keyboard.press('Escape')
    await page.locator('[data-action=progress]').first().click()
    assert.equal(await page.locator('.inspect .option').count(),4)
    await page.keyboard.press('Escape')
    console.log(name,'timer, focus, subjects, tasks and progress verified')
  }
  await page.locator('[data-action=all]').click()
  assert.equal(await page.locator('article').count(),5)
  for(const width of [380,728,1200]){
    await page.setViewportSize({width,height:1000})
    await page.waitForFunction(w=>[...document.querySelectorAll('article')].every(el=>Math.abs(el.getBoundingClientRect().width-w)<1),width,{timeout:3000})
    assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
    console.log('All five designs fit at',width,'px')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}

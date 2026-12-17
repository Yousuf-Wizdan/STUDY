import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const url=pathToFileURL(resolve('docs/prototypes/Studyline.html')).href
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage({viewport:{width:1320,height:900},offline:true})
page.setDefaultTimeout(2800)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const click=a=>page.locator('[data-act="'+a+'"]').first().click()
const views=['Transit','Letterpress','Observatory','Patch','Glasshouse']
mkdirSync('artifacts/prototypes',{recursive:true})
for(const [i,name] of views.entries()){
 await page.goto(url+'?variant='+name)
 for(let j=0;j<3;j++){
 await click('page'+j)
 await page.evaluate(()=>document.fonts.ready)
 await page.mouse.move(1,1)
 await page.screenshot({style:'#bar{display:none!important}',path:'artifacts/prototypes/'+i+j+'.png',fullPage:true})
 }
 await page.keyboard.press('t')
 await page.keyboard.press('s')
 await page.keyboard.press('p')
 await click('edit1')
 await page.selectOption('[name=start]','640')
 await page.locator('form button').click()
 assert.match(await page.locator('main').innerText(),/10:40/)
 await click('add')
 await page.fill('[name=task]','Review notes')
 await page.locator('form button').click()
 if(i===3){
 await click('queue10')
 await click('check10')
 if(await page.locator('[data-act=queue1]').count())await click('queue1')
 }else{
 await click('check10')
 assert.equal(await page.locator('[data-act=check10]').getAttribute('aria-label'),'Reopen Review notes')
 }
 if(i===4){await click('filter1');assert.equal(await page.locator('.entry').count(),2);await click('filter0')}
 await click('go1')
 await page.waitForFunction(()=>document.querySelector('.digits').textContent==='24:59')
 await click('toggle')
 await click('focus')
 await page.keyboard.press('Escape')
 await click('notes')
 await page.fill('textarea','Revisit')
 await page.locator('form button').click()
 await click('finish')
 await click('mode2')
 await page.keyboard.press('r')
 await page.keyboard.press('r')
 await page.getByRole('button',{name:/Start$|Resume/}).first().waitFor()
 await click('compare')
 await page.keyboard.press('Escape')
 await click('toggle')
 await click('mini')
 await page.keyboard.press('Control+k')
 await page.fill('[type=search]','Graph')
 await page.keyboard.press('Enter')
 assert.equal(await page.inputValue('[name=task]'),'Graph traversal')
 await page.keyboard.press('Escape')
 await page.keyboard.press('ArrowRight')
 assert.ok(await page.getByRole('button',{name:'Pause',exact:true}).count())
 assert.equal(await page.locator('#bar .on span').textContent(),views[(i+1)%5])
 console.log(name,'passed')
}
for(const width of [1440,1120,960,768,640,420]){
 await page.setViewportSize({width,height:800})
 await page.goto(url)
 for(let i=1;i<=5;i++){
 await page.keyboard.press(String(i))
 for(const key of ['t','s','p']){
 await page.keyboard.press(key)
 const w=await page.evaluate(()=>document.documentElement.scrollWidth)
 assert.ok(w<=width+1,[i,key,width,w].join(' '))
 }
 }
}
assert.deepEqual(errors,[])
}finally{await browser.close()}

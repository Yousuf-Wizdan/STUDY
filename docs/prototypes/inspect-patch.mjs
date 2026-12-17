import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--disable-lcd-text']})
try{
const page=await browser.newPage({viewport:{width:1230,height:835},offline:true})
const dir='artifacts/patch'
mkdirSync(dir,{recursive:true})
await page.goto(pathToFileURL(resolve('docs/prototypes/Patch.html')).href)
for(let i=1;i<=5;i++){
 await page.keyboard.press(String(i))
 const name=await page.locator('body').getAttribute('data-color')
 assert.equal(name,await page.locator('#bar .on span').textContent())
 for(const [j,k] of ['t','s','p'].entries()){
 await page.keyboard.press(k)
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:dir+'/'+i+j+'.png',style:'#bar{display:none!important}button:focus-visible{outline:none}',fullPage:true})
 const low=await page.evaluate(()=>{
 const luminance=c=>c.match(/[0-9]+/g).slice(0,3).map(n=>n/255).reduce((s,n,i)=>s+[.2126,.7152,.0722][i]*(n<.04045?n/12.92:((n+.055)/1.055)**2.4),0)
 const issues=[]
 for(const el of document.querySelectorAll('#app *')){
 if(!el.offsetWidth||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue
 let parent=el
 while(parent&&getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement
 if(!parent)continue
 const ink=luminance(getComputedStyle(el).color),bg=luminance(getComputedStyle(parent).backgroundColor)
 if((Math.max(ink,bg)+.05)/(Math.min(ink,bg)+.05)<4.5)issues.push(el.innerText)
 }
 return issues
 })
 assert.deepEqual(low,[],name+' '+k+' '+low.join(','))
 }
 console.log(name,'passed')
}
await page.keyboard.press('s')
await page.keyboard.press('r')
await page.keyboard.press('ArrowRight')
assert.equal(await page.locator('body').getAttribute('data-color'),'Carbon')
assert.equal(await page.locator('.primary').first().innerText(),'Pause')
await page.keyboard.press('r')
await page.locator('[data-act=variant3]').click()
assert.equal(await page.locator('body').getAttribute('data-color'),'Merlot')
}finally{await browser.close()}

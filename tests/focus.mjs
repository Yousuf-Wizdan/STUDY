import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { _electron as electron } from 'playwright'

const folder=await mkdtemp(join(tmpdir(),'studyline-focus-'))
const file=name=>join(folder,name)
const args=['.','--user-data-dir='+file('profile'),'--allow-insecure-localhost']
let app,server
const testWindows=!process.argv.includes('--skip-foreground')
if(!testWindows)console.log('Skipping foreground window checks on a busy desktop.')
async function probe(name,expected){
  if(!testWindows)return
  if(app)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].focus())
  const child=spawn(file(name+'.exe'),[])
  let output=''
  child.stderr.pipe(process.stderr)
  child.stdout.on('data',chunk=>output+=chunk)
  try{
    for(let i=0;i<50&&!output.includes(expected);i++)await delay(100)
    assert.ok(output.includes(expected),name+' expected '+expected+' observed '+output)
    console.log(name,output.trim())
  }finally{child.kill()}
}
try{
  if(testWindows)await buildWindows()
  async function buildWindows(){
    await writeFile(file('probe.cs'),`
using System;
using System.Windows.Forms;
class Probe : Form {
  [System.Runtime.InteropServices.DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
  static void Main() {
    var form = new Probe { Text="Studyline disposable window" };
    var timer = new Timer { Interval=1200 };
    form.Shown += delegate { SetForegroundWindow(form.Handle); };
    form.Activated += delegate { Console.WriteLine("foreground"); timer.Start(); };
    form.Deactivate += delegate { timer.Stop(); };
    timer.Tick += delegate { if (GetForegroundWindow()==form.Handle) Console.WriteLine("stayed active");
      else { Console.WriteLine("Windows did not grant foreground focus"); SetForegroundWindow(form.Handle); } };
    form.Resize += delegate { if(form.WindowState==FormWindowState.Minimized) Console.WriteLine("minimized"); };
    Application.Run(form);
  }
}`)
    execFileSync(join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/out:'+file('StudyAllowed.exe'),file('probe.cs')])
    await copyFile(file('StudyAllowed.exe'),file('StudyOther.exe'))
  }
  const apps=execFileSync('powershell.exe',['-NoProfile','-Command','Get-Process | Where-Object MainWindowHandle -ne 0 | Select-Object -ExpandProperty ProcessName -Unique'],{encoding:'utf8'}).trim().split(/\r?\n/)
  apps.push('STUDYALLOWED.exe')
  execFileSync(process.env.OPENSSL??'C:/Program Files/Git/usr/bin/openssl.exe',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',file('key'),'-out',file('cert'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],{stdio:'ignore'})
  const hits=[]
  server=createServer({key:await readFile(file('key')),cert:await readFile(file('cert'))},(req,res)=>{
    hits.push(req.url)
    const other='https://localhost:'+server.address().port+'/outside'
    if(req.url==='/redirect'){res.writeHead(302,{Location:other});res.end();return}
    res.setHeader('Content-Type','text/html')
    res.end('<h1>Study</h1><a href="/lesson">Lesson</a><a href="'+other+'">Outside</a><a href="/redirect">Redirect</a><a target="_blank" href="'+other+'">Popup</a><iframe src="'+other+'"></iframe>')
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const sites=['https://127.0.0.1:'+server.address().port+'/']
  app=await electron.launch({args})
  const page=await app.firstWindow()
  const command=input=>page.evaluate(c=>window.studyline.command(c),input)
  const read=()=>page.evaluate(()=>window.studyline.read())
  const button=name=>page.getByRole('button',{name,exact:true})
  await page.getByRole('heading',{name:'Today',exact:true}).waitFor()
  await command({kind:'put',entry:{table:'subjects',value:{id:'s',name:'Study',code:'S',color:'#aabbcc',target:0,archived:false,order:0}}})
  const start=()=>command({kind:'toggle'})
  const session=await start()
  await assert.rejects(command({kind:'enable-focus',sessionId:'stale',lists:{apps,sites}}))
  await assert.rejects(command({kind:'enable-focus',sessionId:session.active.id,lists:{apps,sites:['file:///C:/']}}))
  assert.equal(session.guard,'off')
  await probe('StudyOther','stayed active')
  await command({kind:'window',action:'focus'})
  await button('Set app limits').click()
  await page.getByLabel(/Allowed apps/).fill(apps.join('\n'))
  await page.getByLabel(/Allowed sites/).fill(sites[0])
  await button('Enable app limits').click()
  const ready=()=>page.getByText('App limits on',{exact:true}).waitFor({timeout:12000})
  await ready()
  assert.ok(await button('Exit app limits').isVisible())
  await page.keyboard.press('Escape')
  await page.locator('.limit-footer').waitFor()
  assert.equal((await read()).guard,'active')
  assert.ok(!(await read()).focusLists.apps.some(name=>name.toLowerCase().includes('studyother')))
  await probe('StudyAllowed','stayed active')
  await probe('StudyOther','minimized')
  assert.equal((await read()).running,true)
  const opened=app.waitForEvent('window')
  await page.getByLabel('Open allowed site').selectOption('0')
  const site=await opened
  await site.getByText('Lesson').click({timeout:8000})
  await site.waitForURL(sites[0]+'lesson')
  assert.equal(await site.evaluate(()=>typeof window.studyline),'undefined')
  for(const link of ['Outside','Popup','Redirect']){
    await site.evaluate(text=>Array.from(document.links).find(a=>a.textContent===text).click(),link)
    await delay(250)
    assert.equal(site.url(),sites[0]+'lesson')
  }
  assert.ok(hits.includes('/redirect'))
  assert.ok(!hits.includes('/outside'))
  assert.equal(app.windows().length,2)
  console.log('Allowed HTTPS lesson loaded. Outside link, iframe, popup and redirect denied.')
  await button('Exit app limits').click()
  await page.locator('.limit-footer').waitFor({state:'detached'})
  assert.equal((await read()).running,true)
  assert.ok(site.isClosed())
  await probe('StudyOther','stayed active')
  const enable=async()=>{
    await command({kind:'enable-focus',sessionId:(await read()).active.id,lists:{apps,sites}})
    await ready()
  }
  await enable()
  assert.equal((await start()).guard,'off')
  assert.equal((await start()).guard,'off')
  await enable()
  assert.equal((await command({kind:'finish'})).guard,'off')
  await probe('StudyOther','stayed active')
  await start()
  await enable()
  await probe('StudyOther','minimized')
  const pid=await app.evaluate(()=>process.pid)
  const monitor=()=>execFileSync('powershell.exe',['-NoProfile','-Command',`(Get-CimInstance Win32_Process -Filter "ParentProcessId=${pid} AND Name='powershell.exe'").ProcessId`],{encoding:'utf8'}).trim()
  const helper=monitor()
  assert.match(helper,/^\d+$/)
  const closed=app.waitForEvent('close',{timeout:10000})
  process.kill(pid,'SIGKILL')
  await closed
  app=null
  await probe('StudyOther','stayed active')
  assert.equal(monitor(),'','Foreground helper must exit with its parent')
  app=await electron.launch({args})
  const restored=await app.firstWindow()
  await restored.waitForFunction(()=>!!window.studyline)
  const state=await restored.evaluate(()=>window.studyline.read())
  assert.equal(state.active.status,'interrupted')
  assert.equal(state.guard,'off')
  assert.deepEqual(state.focusLists.sites,sites)
  console.log('Exit, pause, finish, forced crash and recovery passed.')
  const send=input=>restored.evaluate(c=>window.studyline.command(c),input)
  assert.equal((await send({kind:'recover',action:'resume'})).guard,'off')
  await send({kind:'finish'})
  await send({kind:'settings',value:{...state.settings,notify:false,config:{...state.settings.config,mode:'Pomodoro',auto:true,work:1}}})
  const interval=await send({kind:'toggle'})
  await delay(54000)
  await send({kind:'enable-focus',sessionId:interval.active.id,lists:{apps,sites}})
  await restored.getByText('App limits on',{exact:true}).waitFor()
  let current
  for(let i=0;i<30;i++){
    current=await restored.evaluate(()=>window.studyline.read())
    if(current.active?.kind==='break')break
    await delay(500)
  }
  assert.equal(current.active?.kind,'break')
  assert.equal(current.guard,'off')
  await probe('StudyOther','stayed active')
  console.log('Automatic Pomodoro break released limits.')
}finally{
  server?.close()
  await app?.evaluate(({app})=>app.exit(0)).catch(()=>{})
  await app?.close().catch(()=>{})
  await rm(folder,{recursive:true,force:true,maxRetries:8,retryDelay:200})
}

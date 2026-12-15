import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { _electron as electron } from 'playwright'

const folder=await mkdtemp(join(tmpdir(),'studyline-e2e-'))
const shots=resolve('artifacts/screens')
await mkdir(shots,{recursive:true})
const executable=process.env.STUDYLINE_E2E_EXE
const app=await electron.launch({executablePath:executable,args:[...(executable?[]:['.']),'--user-data-dir='+folder,...(process.env.STUDYLINE_TEST_SOFTWARE_RENDERING?['--disable-gpu']:[])]})
const errors=[]
app.process().stderr.on('data',chunk=>process.stderr.write(chunk))
await app.evaluate(({app})=>{
  app.on('render-process-gone',(_event,_contents,details)=>process.stderr.write('Renderer exited: '+JSON.stringify(details)+'\n'))
  app.on('child-process-gone',(_event,details)=>process.stderr.write('Child exited: '+JSON.stringify(details)+'\n'))
})
try{
  const page=await app.firstWindow()
  page.on('pageerror',error=>errors.push(error.message))
  await page.getByRole('heading',{name:'Today',exact:true}).waitFor({timeout:20000})
  const registered=await app.evaluate(({globalShortcut})=>['Ctrl+Shift+Space','Ctrl+Shift+T','Ctrl+Shift+Y','Ctrl+Shift+F'].map(key=>globalShortcut.isRegistered(key)))
  const shortcutErrors=(await page.evaluate(()=>window.studyline.read())).shortcutErrors
  assert.ok(registered.every((ok,i)=>ok||shortcutErrors.includes(['Ctrl+Shift+Space','Ctrl+Shift+T','Ctrl+Shift+Y','Ctrl+Shift+F'][i])))
  assert.equal(await page.locator('html').getAttribute('data-theme'),'Dark')
  await page.getByRole('button',{name:'Switch to light theme'}).click()
  assert.equal(await page.locator('html').getAttribute('data-theme'),'Light')
  assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--canvas').trim()),'#fff9e9')
  await page.screenshot({path:join(shots,'dashboard-light.png'),animations:'disabled'})
  const checkSceneLayout=async()=>{
    const layout=await page.evaluate(()=>{
      const scene=document.querySelector('.mochi-scene')?.getBoundingClientRect()
      const clock=document.querySelector('.mochi-clock')?.getBoundingClientRect()
      const controls=document.querySelector('.mochi-controls')?.getBoundingClientRect()
      const cat=document.querySelector('.mochi-cat')?.getBoundingClientRect()
      return scene&&clock&&controls&&cat?{clockFits:clock.left>=scene.left&&clock.right<=scene.right,gap:cat.top-controls.bottom}:null
    })
    assert.ok(layout?.clockFits,'Clock must fit inside scene container')
    assert.ok((layout?.gap??0)>=24,`Expected >=24px gap between controls and cat, got ${layout?.gap}`)
  }
  for(const width of [720,800,1101,1450]){
    await page.setViewportSize({width,height:width===800?700:950})
    await checkSceneLayout()
    if(width===800)await page.screenshot({path:join(shots,'dashboard-small.png'),animations:'disabled'})
  }
  await page.getByRole('button',{name:'Switch to dark theme'}).click()
  assert.equal(await page.locator('html').getAttribute('data-theme'),'Dark')
  await page.getByRole('meter',{name:'Daily study goal'}).waitFor()
  const initialSettings=(await page.evaluate(()=>window.studyline.read())).settings
  await page.evaluate(settings=>window.studyline.command({kind:'settings',value:{...settings,sections:settings.sections.filter(s=>s!=='tasks')}}),initialSettings)
  await page.getByRole('heading',{name:'Study list',exact:true}).waitFor({state:'detached'})
  assert.equal(await page.locator('.mochi-day').getByRole('button',{name:'Add task',exact:true}).count(),0)
  await page.evaluate(settings=>window.studyline.command({kind:'settings',value:settings}),initialSettings)
  await page.getByRole('heading',{name:'Study list',exact:true}).waitFor()
  const navigate=name=>page.locator('.sidebar').getByRole('button',{name,exact:true}).click()
  const shot=name=>page.screenshot({path:join(shots,name+'.png'),animations:'disabled'})
  await page.locator('.mochi-day').getByRole('button',{name:'Add subject',exact:true}).click()
  await page.getByLabel('Subject name').fill('Algorithms')
  await page.getByLabel('Short code or icon').fill('ALGO')
  await page.getByRole('button',{name:'Save',exact:true}).click()
  const api=()=>page.evaluate(()=>window.studyline.read())
  const waitState=async(predicate)=>{
    const until=Date.now()+10000
    while(Date.now()<until){const state=await api();if(predicate(state))return state;await new Promise(resolve=>setTimeout(resolve,100))}
    throw new Error('Timed out waiting for the authoritative app state.')
  }
  await page.getByRole('button',{name:'Start Algorithms',exact:true}).click()
  await waitState(state=>state.elapsed>1000)
  assert.equal((await api()).active.status,'running')
  await page.locator('.mochi-scene').getByRole('button',{name:'Pause',exact:true}).click()
  assert.equal((await api()).active.status,'paused')
  await page.locator('.mochi-scene').getByRole('button',{name:'Resume',exact:true}).click()
  await page.locator('.mochi-scene').getByRole('button',{name:'Finish',exact:true}).click()
  assert.equal((await api()).data.sessions.length,1)
  assert.ok((await api()).data.sessions[0].segments[0].ms>1000)
  await navigate('Planner')
  await page.getByRole('button',{name:'Plan a block',exact:true}).click()
  await page.getByLabel('Task',{exact:true}).fill('Graph algorithms')
  await page.locator('dialog select[name=subject]').selectOption({label:'Algorithms'})
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:'Start Graph algorithms'}).waitFor()
  await shot('planner')
  await navigate('Today')
  await page.locator('.mochi-task-name').filter({hasText:'Graph algorithms'}).click()
  await page.getByRole('dialog',{name:'Edit study block'}).waitFor()
  await page.getByRole('button',{name:'Close'}).click()
  await page.getByRole('checkbox',{name:'Complete Graph algorithms'}).check()
  assert.equal((await api()).data.tasks[0].done,true)
  await page.getByRole('checkbox',{name:'Complete Graph algorithms'}).uncheck()
  await page.getByRole('button',{name:'Start Graph algorithms'}).click()
  assert.equal((await api()).active.taskId,(await api()).data.tasks[0].id)
  await navigate('Study Timer')
  await shot('timer')
  const opened=app.waitForEvent('window')
  await page.getByRole('button',{name:'Mini timer',exact:true}).click()
  const mini=await opened
  await mini.getByRole('button',{name:'Pause',exact:true}).waitFor()
  await mini.screenshot({path:join(shots,'floating.png')})
  await mini.getByRole('button',{name:'Pause',exact:true}).click()
  await waitState(state=>state.active?.status==='paused')
  await mini.getByRole('button',{name:'Close mini timer'}).click()
  await navigate('Focus Mode')
  await page.getByRole('button',{name:/Exit focus/}).waitFor()
  await shot('focus')
  await page.keyboard.press('Escape')
  await page.locator('.sidebar').waitFor()
  await page.locator('.mochi-scene').getByRole('button',{name:'Resume',exact:true}).click()
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close())
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isVisible()),false)
  const hidden=await waitState(state=>state.running)
  await waitState(state=>state.elapsed>=hidden.elapsed+1000)
  await app.evaluate(({BrowserWindow,powerMonitor})=>{
    powerMonitor.emit('suspend')
    BrowserWindow.getAllWindows()[0].show()
    powerMonitor.emit('resume')
  })
  await page.getByText('Session interrupted',{exact:true}).waitFor()
  await page.getByRole('button',{name:'Exclude gap & resume'}).click()
  await waitState(state=>state.elapsed>=2000)
  await page.locator('.mochi-scene').getByRole('button',{name:'Finish',exact:true}).click()
  await navigate('Today')
  await shot('dashboard')
  await navigate('Analytics')
  await page.getByRole('heading',{name:'Analytics',exact:true}).waitFor()
  await shot('analytics')
  await navigate('Calendar')
  await page.getByRole('heading',{name:'Calendar',exact:true}).waitFor()
  await navigate('Syllabus')
  await page.getByRole('button',{name:'Add exam',exact:true}).click()
  await page.getByLabel('Exam name').fill('GATE CSE')
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:'Add topic',exact:true}).click()
  await page.getByLabel('Topic',{exact:true}).fill('Graph traversal')
  await page.getByLabel('Chapter',{exact:true}).fill('Graphs')
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('checkbox',{name:'Complete Graph traversal'}).check()
  assert.equal((await api()).data.topics[0].done,true)
  await page.keyboard.press('Control+k')
  await page.getByRole('dialog',{name:'Search Studyline'}).waitFor()
  await page.getByRole('textbox',{name:/Search pages/}).fill('settings')
  await page.keyboard.press('Enter')
  await page.getByRole('heading',{name:'Settings',exact:true}).waitFor()
  await page.getByRole('button',{name:'Data',exact:true}).click()
  const backup=join(folder,'exported.json')
  const sqlite=join(folder,'exported.sqlite')
  const prepareSave=path=>app.evaluate(({dialog},filePath)=>{
    dialog.showSaveDialog=async()=>({canceled:false,filePath})
  },path)
  await prepareSave(backup)
  await page.getByRole('button',{name:'Export JSON',exact:true}).click()
  const readBackup=async path=>{
    for(let attempt=0;attempt<50;attempt++){
      try{return await readFile(path)}catch(error){if(error.code!=='ENOENT')throw error;await new Promise(resolve=>setTimeout(resolve,100))}
    }
    throw new Error('Expected output file was not created.')
  }
  assert.equal(JSON.parse(String(await readBackup(backup))).data.sessions.length,2)
  await prepareSave(sqlite)
  await page.getByRole('button',{name:'Back up SQLite',exact:true}).click()
  assert.equal(String((await readBackup(sqlite)).subarray(0,15)),'SQLite format 3')
  const removed=(await api()).data.sessions[0]
  await page.evaluate(id=>window.studyline.command({kind:'remove',table:'sessions',id}),removed.id)
  assert.equal((await api()).data.sessions.length,1)
  await app.evaluate(({dialog},filePath)=>{
    dialog.showOpenDialog=async()=>({canceled:false,filePaths:[filePath]})
    dialog.showMessageBox=async()=>({response:1,checkboxChecked:false})
  },backup)
  await page.getByRole('button',{name:'Import JSON',exact:true}).click()
  await waitState(state=>state.data.sessions.length===2)
  assert.ok((await api()).data.sessions.some(session=>session.id===removed.id))
  assert.deepEqual(errors,[])
}finally{
  await app.evaluate(({app})=>app.exit(0)).catch(()=>{})
  await app.close().catch(()=>{})
}
const second=await electron.launch({executablePath:executable,args:[...(executable?[]:['.']),'--user-data-dir='+folder,...(process.env.STUDYLINE_TEST_SOFTWARE_RENDERING?['--disable-gpu']:[])]})
try{
  const page=await second.firstWindow()
  await page.getByRole('heading',{name:'Today',exact:true}).waitFor()
  const state=await page.evaluate(()=>window.studyline.read())
  assert.equal(state.data.sessions.length,2)
  assert.equal(state.data.subjects[0].name,'Algorithms')
  assert.equal(state.data.tasks[0].name,'Graph algorithms')
  assert.equal(state.data.topics[0].done,true)
}finally{
  await second.evaluate(({app})=>app.exit(0)).catch(()=>{})
  await second.close().catch(()=>{})
  await rm(folder,{recursive:true,force:true,maxRetries:6,retryDelay:100})
}
console.log('Electron workflows and persistence passed.')


import { browserSettings, initialSettings, pairingKey } from '../../extension/core/contract'
import { Companion } from './companion'
import { safeStorage, app, BrowserWindow, Tray, Menu, Notification, dialog, globalShortcut, ipcMain, nativeImage, nativeTheme, powerMonitor, powerSaveBlocker, screen, session, type Rectangle } from 'electron'
import { randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import { commandSchema, focusLists, type Command, type Snapshot } from '../shared/model'
import { cloudInput } from '../shared/cloud'
import { Cloud } from './cloud'
import { tasksOn } from '../shared/report'
import { wallTime } from '../shared/time'
import { Database } from './database'
import { Timer } from './timer'
import { fileAction, autoBackup, exportReport } from './files'
import { FocusSession } from './focus'
import { Foreground } from './foreground'

app.setName('Studyline')
app.setAppUserModelId('app.studyline.desktop')
if(!app.requestSingleInstanceLock())app.exit(0)
const home=join(__dirname,'../ui/index.html')
const icon=join(__dirname,'icon.png')
const taskbarIcon=app.isPackaged?join(process.resourcesPath,'icon.ico'):join(__dirname,'icon.ico')
const bounds=z.object({x:z.number().int(),y:z.number().int(),width:z.number().int(),height:z.number().int()})
let main:BrowserWindow|null=null
let mini:BrowserWindow|null=null
let tray:Tray|null=null
let db:Database
let timer:Timer
let quit=false
let focus=false
let wake=-1
let shortcutErrors:string[]=[]
let lastApp=''
let lastNotification=0
const watch=new Foreground()
let browser=initialSettings
const companion=new Companion(snapshot,()=>publish(),showMain)
let browserKey=''
let savingBrowser=false
async function saveBrowser(next:typeof browser){
  if(savingBrowser)throw new Error('Wait for browser settings to finish saving.')
  savingBrowser=true
  try{
    const key=next.enabled?browserKey||randomBytes(32).toString('hex'):''
    const encrypted=key?(await safeStorage.encryptStringAsync(key)).toString('base64'):null
    db.transaction(()=>{
      db.state('browserKey',encrypted)
      db.state('browserSettings',next)
    })
    browserKey=key
    browser=next
    companion.reset()
    if(!key)companion.close()
    else if(companion.status==='off'||companion.status==='unavailable')companion.start(key)
    return publish()
  }finally{savingBrowser=false}
}
const savedLists=focusLists.catch({apps:[],sites:[]})
let guard:FocusSession|null=null
let guardFailed=false
function clearGuard(){
  guard?.close()
  guard=null
  guardFailed=false
  watch.stop()
  lastApp=''
}
function exitGuard(){
  clearGuard()
  publish()
}
function checkApp(name:string,pid:number){
  if(!guard){
    if(name)foreground(name)
    return 'monitor'
  }
  if(!guard.ready){
    guard.ready=true
    publish()
  }
  return guard&&timer.active?.id===guard.id&&timer.active.status==='running'&&!guard.allowsApp(name,pid,companion.apps)?'minimize':'allow'
}
function watchFailed(){
  if(!guard)return
  clearGuard()
  guardFailed=true
  publish()
}
let data:Snapshot['data']
let lastCheckpoint=0
let quitDialog=false

function snapshot():Snapshot{
  return {
    browser:{settings:browser,status:companion.status,apps:companion.apps},
    data,settings:db.settings,active:timer.active,elapsed:timer.elapsed,running:timer.active?.status==='running',
    target:timer.target,focus,shortcutErrors,focusLists:savedLists.parse(db.readState('focusLists')),
    guard:guard?(guard.ready?'active':'starting'):guardFailed?'failed':'off'
  }
}
function publish(records=false){
  const running=timer.active?.kind==='study'&&timer.active.status==='running'
  if(!running||(guard&&guard.id!==timer.active?.id))clearGuard()
  if(records)data=db.data()
  const state=snapshot()
  companion.publish(state)
  for(const w of [main,mini])w?.webContents.send('study:snapshot',state)
  trayUpdate()
  if(running&&(guard||state.settings.policy!=='Off'))watch.start(checkApp,watchFailed)
  else if(running){watch.stop();lastApp=''}
  if(focus&&state.settings.wake&&wake<0)wake=powerSaveBlocker.start('prevent-display-sleep')
  if((!focus||!state.settings.wake)&&wake>=0){powerSaveBlocker.stop(wake);wake=-1}
  return state
}
function foreground(name:string){
  const appName=name.toLowerCase().replace(/\.exe$/,'')
  if(appName===lastApp)return
  lastApp=appName
  if(!timer.active||timer.active.status!=='running'||timer.active.kind!=='study')return
  const settings=db.settings
  const protectedApps=['studyline','electron','explorer','shellexperiencehost','searchhost','taskmgr','systemsettings','lockapp','startmenuexperiencehost','applicationframehost','dwm','winlogon']
  const list=settings.appList.split(/[,\n]+/).map(value=>value.trim().toLowerCase().replace(/\.exe$/,'')).filter(Boolean)
  if(settings.policy==='Off'||protectedApps.includes(appName)||!list.length)return
  const flagged=settings.listMode==='Blacklist'?list.includes(appName):!list.includes(appName)
  if(!flagged)return
  db.put('interruptions',{id:randomUUID(),at:Date.now(),app:name})
  if(settings.policy==='Strict')timer.pause(true)
  if((settings.policy==='Warning'||settings.policy==='Strict')&&Date.now()-lastNotification>30000){
    lastNotification=Date.now()
    new Notification({title:'Return to your study session',body:name+' is outside your focus list.'+(settings.policy==='Strict'?' Study timing paused.':'')}).show()
  }
  publish(true)
}
function guarded(run:()=>void){
  try{run()}catch(error){dialog.showErrorBox('Studyline',error instanceof Error?error.message:'The operation failed.')}
}
function toggle(){
  if(timer.active){if(timer.active.status==='interrupted')showMain();else timer.toggle()}
  else{
    const subjects=data.subjects.filter(s=>!s.archived).sort((a,b)=>a.order-b.order)
    const previous=data.sessions.filter(s=>s.kind==='study').at(-1)?.subjectId
    const s=subjects.find(x=>x.id===previous)??subjects[0]
    if(s)timer.start({subjectId:s.id,taskId:null,topicId:null,category:'New syllabus',notes:''})
    else showMain()
  }
  publish(true)
}
function clamp(value:Rectangle){
  const work=screen.getDisplayMatching(value).workArea
  const width=Math.min(value.width,work.width)
  const height=Math.min(value.height,work.height)
  return {width,height,x:Math.max(work.x,Math.min(value.x,work.x+work.width-width)),y:Math.max(work.y,Math.min(value.y,work.y+work.height-height))}
}
function createWindow(kind:'main'|'mini'){
  const floating=kind==='mini'
  const w=new BrowserWindow({
    ...(floating?{width:304,height:92,minWidth:280,minHeight:88,frame:false,skipTaskbar:true,alwaysOnTop:db.settings.top,opacity:db.settings.opacity}:{
      width:1450,height:950,minWidth:720,minHeight:550,titleBarStyle:'hidden',titleBarOverlay:{color:'#111214',symbolColor:'#fff7dd',height:39}
    }),
    title:'Studyline',icon:process.platform==='win32'?taskbarIcon:icon,show:false,backgroundColor:db.settings.theme==='Light'?'#fdfdfc':'#111214',
    webPreferences:{preload:join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}
  })
  if(process.platform==='win32')w.setAppDetails({appId:'app.studyline.desktop',appIconPath:taskbarIcon})
  w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  w.webContents.on('will-navigate',event=>event.preventDefault())
  const saved=bounds.safeParse(db.readState(kind+'Bounds'))
  if(saved.success)w.setBounds(clamp(saved.data))
  else if(floating){
    const work=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
    w.setPosition(work.x+work.width-356,work.y+work.height-145)
  }
  w.on('ready-to-show',()=>w.show())
  let save:ReturnType<typeof setTimeout>|undefined
  const remember=()=>{clearTimeout(save);save=setTimeout(()=>{if(!w.isDestroyed()&&!w.isFullScreen()&&!w.isMaximized())db.state(kind+'Bounds',w.getBounds())},250)}
  w.on('move',remember);w.on('resize',remember)
  w.on('close',event=>{
    if(!floating&&!quit&&db.settings.tray){event.preventDefault();w.hide();return}
    if(!floating&&!quit){event.preventDefault();void askQuit();return}
    if(!w.isFullScreen()&&!w.isMaximized())db.state(kind+'Bounds',w.getBounds())
  })
  w.on('closed',()=>{clearTimeout(save);if(floating)mini=null;else main=null})
  if(!floating){
    w.webContents.on('render-process-gone',()=>{if(guard)exitGuard()})
    w.on('enter-full-screen',()=>{focus=true;publish()})
    w.on('leave-full-screen',()=>{focus=false;publish()})
  }
  void w.loadFile(home,{query:{view:kind}})
  return w
}
function showMain(){
  if(!main)main=createWindow('main')
  else {if(main.isMinimized())main.restore();main.show();main.focus()}
}
function toggleFocus(){
  showMain()
  focus=!focus
  main?.setFullScreen(focus)
  return focus
}
function toggleMini(){if(mini)mini.close();else mini=createWindow('mini')}
function trayUpdate(){
  if(!tray)return
  const subject=data.subjects.find(s=>s.id===timer.active?.subjectId)
  tray.setToolTip(subject?'Studyline · '+subject.name+' · '+timer.active?.status:'Studyline · Ready')
  tray.setContextMenu(Menu.buildFromTemplate([
    ...(guard?[{label:'Exit app limits',click:exitGuard}]:[]),
    {label:'Open Studyline',click:showMain},{label:'Toggle floating timer',click:toggleMini},
    {label:timer.active?.status==='running'?'Pause':'Start / Resume',click:()=>guarded(toggle)},
    {label:'Finish session',enabled:!!timer.active,click:()=>guarded(()=>{timer.finish();publish(true)})},
    {label:'Study subject',submenu:data.subjects.filter(s=>!s.archived).slice(0,20).map(s=>({label:s.name,click:()=>guarded(()=>{timer.start({subjectId:s.id,taskId:null,topicId:null,category:'New syllabus',notes:''});publish(true)})}))},
    {type:'separator'},{label:'Quit Studyline',click:()=>void askQuit()}
  ]))
}
async function askQuit(){
  if(quit||quitDialog)return
  quitDialog=true
  try{
    if(timer.active){
      const answer=await dialog.showMessageBox({type:'warning',buttons:['Keep running','Save and quit'],defaultId:0,cancelId:0,message:'A study session is active.',detail:'Save and quit ends this session. Closing the window can keep the timer running in the tray.'})
      if(answer.response!==1)return
      timer.finish()
    }
    quit=true
    app.quit()
  }finally{quitDialog=false}
}
function shortcuts(){
  globalShortcut.unregisterAll()
  shortcutErrors=[]
  const actions={timer:toggle,mini:toggleMini,main:()=>main?.isVisible()?main.hide():showMain(),focus:()=>{toggleFocus();publish()}}
  for(const key of Object.keys(actions)){
    if(!isShortcut(key))continue
    const accelerator=db.settings.shortcuts[key]
    if(!accelerator)continue
    try{if(!globalShortcut.register(accelerator,()=>guarded(actions[key])))shortcutErrors.push(accelerator)}
    catch{shortcutErrors.push(accelerator)}
  }
}
function isShortcut(key:string):key is 'timer'|'mini'|'main'|'focus'{return ['timer','mini','main','focus'].includes(key)}
function applySettings(){
  const settings=db.settings
  shortcuts()
  mini?.setAlwaysOnTop(settings.top)
  mini?.setOpacity(settings.opacity)
  const light=settings.theme==='Light'||settings.theme==='System'&&!nativeTheme.shouldUseDarkColors
  main?.setTitleBarOverlay({color:light?'#fdfdfc':settings.theme==='OLED'?'#000000':'#111214',symbolColor:light?'#202218':'#fafaf4',height:39})
  if(app.isPackaged&&process.platform==='win32')app.setLoginItemSettings({openAtLogin:settings.startup})
}
async function handle(command:Command){
  switch(command.kind){
    case 'browser-settings':return saveBrowser(command.value)
    case 'enable-focus':
      if(process.platform!=='win32'||timer.active?.kind!=='study'||timer.active.status!=='running'||timer.active.id!==command.sessionId)
        throw new Error('Start a Windows study interval first.')
      if(command.browserApp&&!companion.apps.includes(command.browserApp))throw new Error('Connect the selected browser first.')
      db.state('focusLists',command.lists)
      clearGuard()
      guard=new FocusSession(command.sessionId,command.lists,command.browserApp)
      return publish()
    case 'exit-focus':clearGuard();return publish()
    case 'open-site':
      if(!guard)throw new Error('App limits are off.')
      guard.open(command.index,exitGuard)
      return snapshot()
    case 'start': if(!data.subjects.some(s=>s.id===command.value.subjectId&&!s.archived))throw new Error('Choose an active subject.');timer.start(command.value);break
    case 'toggle':toggle();break
    case 'finish':timer.finish();break
    case 'annotate':timer.annotate(command.category,command.notes,command.topicId);break
    case 'recover':timer.recover(command.action,command.addMinutes);break
    case 'put':
            if(command.entry.table==='sessions'){
        const value=command.entry.value
        if(value.source!=='manual')throw new Error('Edited sessions must be marked manual.')
        const conflicts=data.sessions.filter(s=>s.id!==value.id&&s.kind===value.kind).flatMap(s=>s.segments)
        const combined=[...conflicts,...value.segments]
        if(value.segments.some(segment=>combined.some(other=>other!==segment&&other.start<segment.start+segment.ms&&segment.start<other.start+other.ms)))throw new Error('This entry overlaps a recorded interval. Correct the existing session instead.')
        if(value.segments.some(segment=>segment.start+segment.ms>Date.now()+60000))throw new Error('Study history cannot extend into the future.')
      }
      db.put(command.entry.table,command.entry.value);break
    case 'remove':
      if(command.table==='subjects'&&(timer.active?.subjectId===command.id||data.sessions.some(s=>s.subjectId===command.id)||data.tasks.some(t=>t.subjectId===command.id)||data.topics.some(t=>t.subjectId===command.id)))throw new Error('Archive this subject to keep its linked records.')
      db.transaction(()=>{
        if(command.table==='exams'){
          for(const t of data.topics.filter(t=>t.examId===command.id))db.remove('topics',t.id)
          for(const m of data.mocks.filter(m=>m.examId===command.id))db.remove('mocks',m.id)
        }
        db.remove(command.table,command.id)
      })
      break
    case 'settings':db.settings=command.value;applySettings();break
    case 'window':
      switch(command.action){
        case 'mini':toggleMini();break
        case 'main':showMain();break
        case 'focus':toggleFocus();break
        case 'close-mini':mini?.close();break
        case 'expand-mini':if(mini)mini.setSize(mini.getBounds().width,mini.getBounds().height>170?92:230);break
        case 'palette':showMain();main?.webContents.send('study:palette');break
      }
      return publish()
    case 'export-report':await exportReport(db,command);break
    case 'file':await fileAction(command.action,db,()=>!!timer.active);applySettings();break
  }
  return publish(true)
}
app.on('second-instance',()=>showMain())
app.on('window-all-closed',()=>{})
app.on('before-quit',event=>{if(!quit){event.preventDefault();void askQuit();return}globalShortcut.unregisterAll();companion.close();clearGuard()})
void app.whenReady().then(async()=>{
  session.defaultSession.setPermissionRequestHandler((_webContents,_permission,callback)=>callback(false))
  session.defaultSession.setPermissionCheckHandler(()=>false)
  db=new Database(join(app.getPath('userData'),'studyline.sqlite'))
  timer=new Timer(db)
  data=db.data()
  browser=browserSettings.catch(initialSettings).parse(db.readState('browserSettings'))
  if(browser.enabled){
    try{
      const saved=db.readState('browserKey')
      if(typeof saved!=='string')throw new Error('Missing browser key')
      const decrypted=await safeStorage.decryptStringAsync(Buffer.from(saved,'base64'))
      browserKey=pairingKey.parse(decrypted.result)
      companion.start(browserKey)
    }catch{
      browser={...browser,enabled:false}
      process.stderr.write('Browser pairing unavailable. Enable browser protection to pair again.\n')
    }
  }
  const trusted=(event:Electron.IpcMainInvokeEvent)=>event.senderFrame===event.sender.mainFrame&&event.senderFrame.url.split('?')[0]===pathToFileURL(home).href
  ipcMain.handle('study:pairing-key',event=>{
    if(!trusted(event)||event.sender!==main?.webContents||!browser.enabled)throw new Error('Pairing unavailable.')
    return browserKey
  })
  ipcMain.handle('study:read',event=>{if(!trusted(event))throw new Error('Untrusted window.');return snapshot()})
  let cloud:Cloud
  try{cloud=new Cloud(db,snapshot,state=>main?.webContents.send('study:cloud-state',state))}
  catch(error){
    process.stderr.write('Optional cloud configuration: '+String(error)+'\n')
    delete process.env.STUDYLINE_SUPABASE_URL
    cloud=new Cloud(db,snapshot,()=>{})
  }
  ipcMain.handle('study:cloud',async(event,input:unknown)=>{
    if(!trusted(event))throw new Error('Untrusted window.')
    const command=cloudInput.parse(input)
    const result=await cloud.command(command)
    if(command.kind==='download'){applySettings();publish(true)}
    return result
  })
  setInterval(()=>{void cloud.heartbeat().catch(()=>{})},30000).unref()
  let fileBusy=false
  ipcMain.handle('study:command',async(event,input:unknown)=>{
    if(!trusted(event))throw new Error('Untrusted window.')
    const command=commandSchema.parse(input)
    if(command.kind!=='file'&&command.kind!=='export-report')return handle(command)
    if(fileBusy)throw new Error('Another file action is open.')
    fileBusy=true
    try{return await handle(command)}finally{fileBusy=false}
  })
  showMain()
  applySettings()
  nativeTheme.on('updated',()=>{if(db.settings.theme==='System'){applySettings();publish()}})
  tray=new Tray(nativeImage.createFromPath(icon))
  tray.on('click',showMain)
  publish()
  powerMonitor.on('suspend',()=>guarded(()=>{timer.pause(true);publish()}))
  powerMonitor.on('lock-screen',()=>guarded(()=>{timer.pause(true);publish()}))
  powerMonitor.on('resume',()=>publish())
  screen.on('display-removed',()=>{if(mini)mini.setBounds(clamp(mini.getBounds()))})
  screen.on('display-metrics-changed',()=>{if(mini)mini.setBounds(clamp(mini.getBounds()))})
  const backup=()=>{void autoBackup(db).catch(error=>process.stderr.write(String(error)+'\n'))}
  backup()
  let reminderDay=''
  const reminded=new Set<string>()
  setInterval(()=>{
    const settings=db.settings
    if(!settings.notify||!Notification.isSupported())return
    const now=Date.now()
    const date=new Intl.DateTimeFormat('sv-SE',{timeZone:settings.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
    if(date!==reminderDay){reminderDay=date;reminded.clear()}
    for(const task of tasksOn(data.tasks,date)){
      if(task.done||reminded.has(task.id)||timer.active?.taskId===task.id)continue
      const lag=now-wallTime(date,task.start,settings.zone)
      if(lag<0||lag>60000)continue
      reminded.add(task.id)
      new Notification({title:'Scheduled study block',body:task.name,silent:!settings.sound}).show()
    }
  },30000).unref()
  setInterval(backup,3600000).unref()
  setInterval(()=>{
    if(timer.active?.status!=='running')return
    try{
      if(timer.tick()){
        if(db.settings.notify&&Notification.isSupported())new Notification({title:'Interval complete',body:timer.active?.kind==='break'?'Time for a break.':'Ready for your next interval.',silent:!db.settings.sound}).show()
        publish(true)
      }else{
        const idle=db.settings.idle
        const idleSeconds=idle?powerMonitor.getSystemIdleTime():0
        if(idle&&idleSeconds>=idle*60){
          timer.pause(true,idleSeconds*1000)
          publish()
        }else if(performance.now()-lastCheckpoint>=5000){
          lastCheckpoint=performance.now()
          timer.checkpoint()
        }
      }
    }catch(error){process.stderr.write(String(error)+'\n')}
  },1000).unref()
}).catch(error=>{dialog.showErrorBox('Studyline could not start',String(error));app.exit(1)})

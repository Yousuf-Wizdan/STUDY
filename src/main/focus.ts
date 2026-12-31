import { type BrowserWindow, Menu, session } from 'electron'
import { createStudyWindow } from './branding'
import { randomUUID } from 'node:crypto'
import type { FocusLists } from '../shared/model'

const systemApps=new Set(['explorer','shellexperiencehost','searchhost','taskmgr','systemsettings','lockapp','startmenuexperiencehost','applicationframehost','dwm','winlogon','consent','credentialuibroker','osk','narrator','magnify','textinputhost','sihost'])
const executable=(name:string)=>name.toLowerCase().replace(/\.exe$/,'')

export class FocusSession {
  private window:BrowserWindow|null=null
  private apps:Set<string>
  private origins:Set<string>
  private browser?:Electron.Session
  ready=false
  constructor(readonly id:string,private lists:FocusLists,private browserApp?:string){
    this.apps=new Set(lists.apps.map(executable))
    this.origins=new Set(lists.sites.map(site=>new URL(site).origin))
  }
  allowsApp(name:string,pid:number,connected:string[]){
    const app=name.toLowerCase()
    return !name||pid===process.pid||systemApps.has(app)||this.apps.has(app)||
      (this.browserApp===app&&connected.includes(app))
  }
  private allowsSite(address:string){
    const url=URL.parse(address)
    return !!url&&url.protocol==='https:'&&!url.username&&!url.password&&this.origins.has(url.origin)
  }
  private createBrowser(){
    const isolated=session.fromPartition('focus-'+randomUUID(),{cache:false})
    isolated.setPermissionRequestHandler((_contents,_permission,respond)=>respond(false))
    isolated.setPermissionCheckHandler(()=>false)
    isolated.on('will-download',event=>event.preventDefault())
    isolated.webRequest.onBeforeRequest((request,respond)=>{
      const frame=request.resourceType==='mainFrame'||request.resourceType==='subFrame'
      respond({cancel:frame&&!this.allowsSite(request.url)})
    })
    return isolated
  }
  open(index:number,exit:()=>void){
    const address=this.lists.sites[index]
    if(!address||!this.ready)throw new Error('Choose an allowed site during focus.')
    if(!this.window){
      this.browser??=this.createBrowser()
      const w=createStudyWindow({show:false,width:1040,height:780,title:'Studyline',webPreferences:{
        session:this.browser,disableDialogs:true,sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,webSecurity:true
      }})
      this.window=w
      w.setMenu(Menu.buildFromTemplate([
        {label:'Back',click:()=>w.webContents.navigationHistory.goBack()},
        {label:'Exit app limits',click:exit}
      ]))
      w.on('page-title-updated',event=>event.preventDefault())
      w.webContents.on('did-navigate',(_,url)=>w.setTitle('Studyline · '+new URL(url).host))
      w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
      w.webContents.on('will-attach-webview',event=>event.preventDefault())
      w.webContents.on('will-frame-navigate',event=>{
        if(!this.allowsSite(event.url)){
          event.preventDefault()
          if(event.isMainFrame)w.setTitle('Studyline · Site outside your list')
        }
      })
      w.webContents.on('will-redirect',(event,url)=>{if(!this.allowsSite(url))event.preventDefault()})
      w.webContents.on('will-prevent-unload',event=>event.preventDefault())
      w.on('closed',()=>{this.window=null})
    }
    const w=this.window
    w.show()
    void w.loadURL(address).catch(()=>{if(!w.isDestroyed())w.setTitle('Studyline · Could not open site')})
  }
  close(){
    this.window?.destroy()
    if(this.browser){
      this.browser.webRequest.onBeforeRequest(null)
      void this.browser.clearStorageData().catch(error=>process.stderr.write(String(error)+'\n'))
    }
  }
}

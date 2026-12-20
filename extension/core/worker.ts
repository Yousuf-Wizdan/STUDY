import { connect } from './channel'
import { pairingKey, protecting, type Update } from './contract'
import { modules, dispatchNavigation } from './registry'

let channel:ReturnType<typeof connect>|undefined
let current:Update|null=null
let key=''
const popups=new Set<chrome.runtime.Port>()
const pages=new Set<chrome.runtime.Port>()
const alarm='studyline-reconnect'
const policies=modules.onBlock&&(modules.evaluateDomain||modules.evaluateYouTube)

function notify(port:chrome.runtime.Port){
  port.postMessage({current,paired:!!key,connecting:!!channel&&!current,policies:!!policies})
}
function navigate(tabId:number,url:string){
  if(current&&current.expires>Date.now()&&/^https?:\/\//.test(url))dispatchNavigation(tabId,url,current.state)
}
if(policies)chrome.tabs.onUpdated.addListener((id,change)=>{
  if(change.url)navigate(id,change.url)
})
function publish(value:Update|null){
  const previous=current?.state
  current=value
  popups.forEach(notify)
  pages.forEach(port=>port.postMessage(value))
  if(policies&&value&&protecting(value.state)&&(!previous||!protecting(previous)||previous.sessionId!==value.state.sessionId)){
    void chrome.tabs.query({}).then(tabs=>{
      for(const tab of tabs)if(tab.id!==undefined&&tab.url)navigate(tab.id,tab.url)
    })
  }
}
function retry(){
  if(!key||channel)return
  channel=connect(key,publish,()=>{
    channel=undefined
    publish(null)
  })
  popups.forEach(notify)
}
async function load(){
  await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
  const saved=pairingKey.safeParse((await chrome.storage.local.get('key')).key)
  if(saved.success){
    key=saved.data
    if(!await chrome.alarms.get(alarm))await chrome.alarms.create(alarm,{periodInMinutes:1})
    retry()
  }
}
let ready=load()
chrome.alarms.onAlarm.addListener(event=>{if(event.name===alarm)retry()})
chrome.runtime.onStartup.addListener(retry)
chrome.runtime.onInstalled.addListener(retry)
chrome.runtime.onConnect.addListener(port=>{
  const sender=port.sender
  if(sender?.id!==chrome.runtime.id)return port.disconnect()
  if(port.name==='study-page'&&sender.frameId===0&&sender.tab&&sender.url?.startsWith('https://')){
    pages.add(port)
    port.onDisconnect.addListener(()=>pages.delete(port))
    port.postMessage(current)
    return
  }
  if(port.name!=='popup'||sender.url!==chrome.runtime.getURL('popup.html'))return port.disconnect()
  popups.add(port)
  port.onDisconnect.addListener(()=>popups.delete(port))
  port.onMessage.addListener(input=>{
    if(input==='open'){channel?.open();return}
    if(input==='retry'){retry();return}
    if(input==='forget'){
      ready=ready.then(async()=>{
        key=''
        channel?.close()
        publish(null)
        await chrome.alarms.clear(alarm)
        await chrome.storage.local.remove('key')
      })
      return
    }
    const parsed=pairingKey.safeParse(input)
    if(!parsed.success)return
    ready=ready.then(async()=>{
      await chrome.storage.local.set({key:parsed.data})
      key=parsed.data
      channel?.close()
      await chrome.alarms.create(alarm,{periodInMinutes:1})
      retry()
    })
  })
  void ready.then(()=>{
    if(!popups.has(port))return
    retry()
    notify(port)
  })
})

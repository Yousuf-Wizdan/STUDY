import { protecting, type Update } from './contract'
import { modules } from './registry'

const port=chrome.runtime.connect({name:'study-page'})
let cleanup:(()=>void)|undefined
let deadline:number|undefined
function release(){
  clearTimeout(deadline)
  cleanup?.()
  cleanup=undefined
}
port.onDisconnect.addListener(release)
port.onMessage.addListener((value:Update|null)=>{
  clearTimeout(deadline)
  if(!value||!protecting(value.state)||!value.state.youtubeStudyMode||value.expires<=Date.now())return release()
  const {state,expires}=value
  deadline=window.setTimeout(release,Math.min(expires,state.endsAt??expires)-Date.now())
  cleanup??=modules.mountYouTubeClean?.(document,state)
})

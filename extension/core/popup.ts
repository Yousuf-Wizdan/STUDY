import type { Update } from './contract'

const status=document.querySelector<HTMLElement>('#status')!
const phase=document.querySelector<HTMLElement>('#phase')!
const subject=document.querySelector('h1')!
const task=document.querySelector<HTMLElement>('#task')!
const clock=document.querySelector('time')!
const details=document.querySelector('dl')!
const form=document.querySelector('form')!
const input=document.querySelector('input')!
const openButton=document.querySelector<HTMLButtonElement>('#open')!
const retry=document.querySelector<HTMLButtonElement>('#retry')!
const forget=document.querySelector<HTMLButtonElement>('#forget')!
const port=chrome.runtime.connect({name:'popup'})
let timer:number|undefined

type View={current:Update|null;paired:boolean;connecting:boolean;policies:boolean}
function render({current,paired,connecting,policies}:View){
  clearInterval(timer)
  const state=current?.state
  status.textContent=state?'Connected':connecting?'Connecting':'Disconnected'
  status.classList.toggle('online',!!state)
  form.hidden=!!state
  forget.hidden=!paired
  retry.hidden=!!state||!paired||connecting
  details.hidden=openButton.hidden=!state
  clock.hidden=!state?.endsAt
  phase.textContent=state?{study:'Study session',paused:'Paused',break:'Break',idle:'Ready'}[state.phase]:'Protection off'
  subject.title=subject.textContent=state?.subject||(state?'No active session':'Connect your desktop')
  task.title=task.textContent=state?.task??''
  if(!current||!state)return
  input.value=''
  document.querySelector('#level')!.textContent=state.protection[0].toUpperCase()+state.protection.slice(1)
  document.querySelector('#protection')!.textContent=policies?(state.active?'On':'Off'):'Timer only · no blocking'
  function tick(){
    const now=Date.now()
    if(current&&now>=current.expires){offline();return}
    if(!state?.endsAt)return
    const seconds=Math.max(0,Math.ceil((state.endsAt-now)/1000))
    clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  }
  timer=window.setInterval(tick,1000)
  tick()
}
function offline(){render({current:null,paired:true,connecting:false,policies:false})}
port.onMessage.addListener(render)
port.onDisconnect.addListener(()=>location.reload())
form.onsubmit=event=>{
  event.preventDefault()
  port.postMessage(input.value)
  input.value=''
}
openButton.onclick=()=>port.postMessage('open')
forget.onclick=()=>port.postMessage('forget')
retry.onclick=()=>port.postMessage('retry')
window.addEventListener('pagehide',()=>{clearInterval(timer);port.disconnect()})

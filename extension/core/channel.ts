import { endpoint, envelope, pairingKey, update, validUpdate, type Update } from './contract'

const encoder=new TextEncoder()
function hex(bytes:Uint8Array){
  return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}
function unhex(value:string){
  return Uint8Array.from(value.match(/../g)??[],n=>parseInt(n,16))
}

export function connect(key:string,receive:(message:Update)=>void,closed:()=>void){
  const socket=new WebSocket('ws://'+endpoint)
  const nonce=hex(crypto.getRandomValues(new Uint8Array(32)))
  let binding:Uint8Array<ArrayBuffer>|undefined
  let revision=-1
  let stopped=false
  let deadline=setTimeout(close,6000)
  let exitWaiter:{resolve:(ok:boolean)=>void;timer:ReturnType<typeof setTimeout>}|undefined
  function close(){
    if(stopped)return
    stopped=true
    clearTimeout(deadline)
    if(exitWaiter){clearTimeout(exitWaiter.timer);exitWaiter.resolve(false);exitWaiter=undefined}
    socket.close()
    closed()
  }
  async function read(text:string){
    if(stopped)return
    if(text==='exit:ok'||text==='exit:denied'){
      const waiter=exitWaiter
      if(waiter){clearTimeout(waiter.timer);exitWaiter=undefined;waiter.resolve(text==='exit:ok')}
      return
    }
    if(!binding){
      const challenge=pairingKey.parse(text)
      binding=encoder.encode(challenge+nonce)
      const signing=await crypto.subtle.importKey('raw',encoder.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign'])
      const mac=hex(new Uint8Array(await crypto.subtle.sign('HMAC',signing,binding)))
      if(!stopped)socket.send(JSON.stringify({nonce,mac}))
      return
    }
    const {iv,body}=envelope.parse(JSON.parse(text))
    const decrypt=await crypto.subtle.importKey('raw',unhex(key),'AES-GCM',false,['decrypt'])
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:unhex(iv),additionalData:binding},decrypt,
      Uint8Array.from(atob(body),c=>c.charCodeAt(0)))
    const next=update.parse(JSON.parse(new TextDecoder().decode(data)))
    if(stopped||!validUpdate(next,revision,Date.now()))return
    revision=next.state.revision
    clearTimeout(deadline)
    deadline=setTimeout(close,next.expires-Date.now())
    receive(next)
  }
  let queue=Promise.resolve()
  socket.onmessage=({data})=>{
    if(typeof data!=='string'||data.length>1_001_000)return close()
    queue=queue.then(()=>read(data)).catch(close)
  }
  socket.onclose=socket.onerror=close
  return {
    close,
    open:()=>{if(!stopped&&revision>=0&&socket.readyState===WebSocket.OPEN)socket.send('open')},
    // A deliberate, session-scoped Deep Focus exit. No web page can send this:
    // the socket is authenticated and the desktop validates its own session.
    requestExit(sessionId:string){
      if(stopped||!binding||socket.readyState!==WebSocket.OPEN)return Promise.resolve(false)
      if(exitWaiter)return Promise.resolve(false)
      return new Promise<boolean>(resolve=>{
        const timer=setTimeout(()=>{
          if(exitWaiter?.timer===timer){exitWaiter=undefined;resolve(false)}
        },5000)
        exitWaiter={resolve,timer}
        socket.send(JSON.stringify({command:'exit',sessionId}))
      })
    }
  }
}

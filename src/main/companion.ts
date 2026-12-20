import { createCipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import { z } from 'zod'
import { WebSocket, WebSocketServer } from 'ws'
import { endpoint, extensionOrigin, heartbeat, lifetime, proof, type BrowserSettings, type FocusState } from '../../extension/core/contract'
import type { Snapshot } from '../shared/model'

export function project(snapshot:Pick<Snapshot,'active'|'target'|'elapsed'|'data'>,settings:BrowserSettings,revision:number,now:number,suspended?:string|null):FocusState{
  const {active:a,target,elapsed,data}=snapshot
  const policy={
    protection:settings.protection,youtubeStudyMode:settings.youtubeStudyMode,
    blockedDomains:settings.blockedDomains,approvedVideoIds:settings.approvedVideoIds,
    approvedPlaylistIds:settings.approvedPlaylistIds
  }
  const phase=!a?'idle':a.status!=='running'?'paused':a.kind
  return {
    ...policy,version:1,revision,phase,active:settings.enabled&&phase==='study'&&a?.id!==suspended,sessionId:a?.id??null,
    subject:data.subjects.find(s=>s.id===a?.subjectId)?.name??'',
    task:data.tasks.find(t=>t.id===a?.taskId)?.name??'',
    endsAt:a?.status==='running'&&target?now+Math.max(0,target-elapsed):null
  }
}

export const exitCommand=z.strictObject({command:z.literal('exit'),sessionId:z.string().min(1).max(80)})

export class Companion {
  private server?:WebSocketServer
  private peers=new Map<WebSocket,{binding:string;app:string}>()
  private beat?:NodeJS.Timeout
  private failed=false
  private revision=0
  private suspended:string|null=null
  constructor(private snapshot:()=>Snapshot,private changed:()=>void,private open:()=>void){}
  get apps(){
    return [...new Set(Array.from(this.peers.values(),peer=>peer.app).filter(Boolean))]
  }
  get status(){
    if(this.failed)return 'unavailable'
    if(!this.server)return 'off'
    return this.peers.size?'connected':'disconnected'
  }
  start(key:string){
    this.close()
    const server=this.server=new WebSocketServer({
      host:'127.0.0.1',port:Number(endpoint.split(':')[1]),maxPayload:256,perMessageDeflate:false,
      verifyClient:({origin,req}:{origin:string;req:IncomingMessage})=>origin===extensionOrigin&&req.headers.host===endpoint&&req.url==='/'&&server.clients.size<12
    })
    server.on('error',()=>{
      if(this.server!==server)return
      this.close()
      this.failed=true
      this.changed()
    })
    server.on('connection',(socket,request)=>{
      const agent=request.headers['user-agent']??''
      const app=agent.includes('Edg/')?'msedge':agent.includes('Chrome/')?'chrome':''
      const challenge=randomBytes(32).toString('hex')
      const deadline=setTimeout(()=>socket.terminate(),5000)
      socket.on('error',()=>socket.terminate())
      socket.on('close',()=>{
        clearTimeout(deadline)
        if(this.peers.delete(socket)){
          if(!this.peers.size)clearInterval(this.beat)
          this.changed()
        }
      })
      socket.on('message',(bytes,binary)=>{
        if(binary||server!==this.server)return socket.terminate()
        const text=bytes.toString()
        if(this.peers.has(socket)){
          if(text==='open'){
            this.open()
            return
          }
          let command:unknown
          try{command=JSON.parse(text)}catch{return socket.terminate()}
          const parsed=exitCommand.safeParse(command)
          if(!parsed.success)return socket.terminate()
          socket.send(this.endProtection(parsed.data.sessionId)?'exit:ok':'exit:denied')
          return
        }
        let input:unknown
        try{input=JSON.parse(text)}catch{return socket.terminate()}
        const parsed=proof.safeParse(input)
        if(!parsed.success)return socket.terminate()
        const {nonce,mac}=parsed.data
        const binding=challenge+nonce
        const expected=createHmac('sha256',key).update(binding).digest()
        if(!timingSafeEqual(expected,Buffer.from(mac,'hex')))return socket.terminate()
        clearTimeout(deadline)
        this.peers.set(socket,{binding,app})
        if(this.peers.size===1)this.beat=setInterval(()=>this.publish(),heartbeat)
        this.changed()
      })
      socket.send(challenge)
    })
    this.key=Buffer.from(key,'hex')
  }
  private key=Buffer.alloc(0)
  /** Deliberate Deep Focus exit: lift browser protection for this session only. */
  endProtection(sessionId:string){
    const current=this.snapshot()
    if(!current.browser.settings.enabled||current.active?.id!==sessionId||
      current.active.status!=='running'||current.active.kind!=='study'||this.suspended===sessionId)return false
    this.suspended=sessionId
    this.publish(current)
    this.changed()
    return true
  }
  /** Settings changes are a fresh decision and clear a session suspension. */
  reset(){
    this.suspended=null
  }
  publish(stateSnapshot?:Snapshot){
    if(!this.peers.size)return
    const now=Date.now()
    const snapshot=stateSnapshot??this.snapshot()
    const state=project(snapshot,snapshot.browser.settings,++this.revision,now,this.suspended)
    const data=JSON.stringify({state,expires:now+lifetime,clean:snapshot.browser.settings.clean})
    for(const [socket,{binding}] of this.peers){
      if(socket.readyState!==WebSocket.OPEN||socket.bufferedAmount>1_000_000){socket.terminate();continue}
      const iv=randomBytes(12)
      const cipher=createCipheriv('aes-256-gcm',this.key,iv)
      cipher.setAAD(Buffer.from(binding))
      const body=Buffer.concat([cipher.update(data),cipher.final(),cipher.getAuthTag()]).toString('base64')
      socket.send(JSON.stringify({iv:iv.toString('hex'),body}))
    }
  }
  close(){
    this.failed=false
    clearInterval(this.beat)
    this.peers.clear()
    this.server?.clients.forEach(socket=>socket.terminate())
    this.server?.close()
    this.server=undefined
    this.key.fill(0)
  }
}

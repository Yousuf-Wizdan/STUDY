import { randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import type { Active, Start } from '../shared/model'
import { total } from '../shared/time'
import type { Database } from './database'

export class Timer {
  active:Active|null
  private anchor:{mono:number;index:number;base:number}|null=null
  constructor(private db:Database,private clock={wall:Date.now,mono:()=>performance.now()}){
    const active=db.active
    this.active=active?.status==='running'?{...active,status:'interrupted'}:active
    if(this.active!==active)this.db.active=this.active
  }
  get elapsed(){
    const counted=total(this.active?.segments??[])
    return this.anchor?counted+this.pending:counted
  }
  get target(){
    const a=this.active
    if(!a || a.config.mode==='Stopwatch')return 0
    return 60000*(a.kind==='study'?a.config.work:a.cycle===a.config.cycles?a.config.long:a.config.short)
  }
  private get pending(){return this.anchor?Math.max(0,Math.floor(this.clock.mono()-this.anchor.mono)-this.anchor.base):0}
  private open(){
    if(!this.active)return
    const start=this.clock.wall()
    this.active={...this.active,status:'running',checkpoint:start,segments:[...this.active.segments,{start,ms:0}]}
    this.anchor={mono:this.clock.mono(),index:this.active.segments.length-1,base:0}
  }
  private persist(){
    this.db.active=this.active?{...this.active,segments:this.active.segments.filter(s=>s.ms>0)}:null
  }
  checkpoint(limit=Infinity){
    if(!this.active || !this.anchor)return
    const segment=this.active.segments[this.anchor.index]
    const increment=Math.max(0,Math.min(this.pending,limit-total(this.active.segments)))
    segment.ms+=increment
    this.anchor.base+=increment
    this.active.checkpoint=this.clock.wall()
    this.persist()
  }
  start(value:Start){
    if(!this.db.has('subjects',value.subjectId))throw new Error('Choose an existing subject.')
    const config=this.db.settings.config
    this.commit(()=>{this.active={...value,id:randomUUID(),kind:'study',segments:[],status:'paused',checkpoint:this.clock.wall(),config,cycle:1};this.open()})
  }
  private commit(next:()=>void){
    const previous=structuredClone(this.active)
    const anchor=this.anchor?{...this.anchor}:null
    try{
      this.db.transaction(()=>{
        this.checkpoint(this.target||Infinity)
        if(this.active){
          const segments=this.active.segments.filter(s=>s.ms>0)
          if(segments.length)this.db.finish({...this.active,segments,source:'timer'})
        }
        this.active=null
        this.anchor=null
        next()
        this.persist()
      })
    }catch(error){this.active=previous;this.anchor=anchor;throw error}
  }
  finish(){this.commit(()=>{})}
  pause(interrupt=false,unconfirmed=0){
    if(!this.active || this.active.status!=='running')return
    this.checkpoint(this.target||Infinity)
    if(unconfirmed&&this.anchor){
      const segment=this.active.segments[this.anchor.index]
      const deducted=Math.min(segment.ms,unconfirmed)
      segment.ms-=deducted
      this.active.checkpoint-=deducted
    }
    this.anchor=null
    this.active={...this.active,status:interrupt?'interrupted':'paused',segments:this.active.segments.filter(s=>s.ms>0)}
    this.persist()
  }
  toggle(){
    if(!this.active)return
    if(this.active.status==='running')this.pause()
    else if(this.active.status==='paused'){this.open();this.persist()}
  }
  recover(action:'resume'|'keep'|'finish'|'discard',addMinutes?:number){
    const a=this.active
    if(a?.status!=='interrupted')return
    if(action==='discard'){this.active=null;this.persist();return}
    if(action==='finish'){this.finish();return}
    if(action==='keep'){
      const gap=Math.max(0,this.clock.wall()-a.checkpoint)
      const ms=Math.floor(Math.min(gap,addMinutes===undefined?86400000:addMinutes*60000,this.target?Math.max(0,this.target-this.elapsed):Infinity))
      if(ms)a.segments.push({start:a.checkpoint,ms})
    }
    this.open()
    this.persist()
  }
  annotate(category:string,notes:string,topicId:string|null){
    if(!this.active)throw new Error('Start a session first.')
    this.active={...this.active,category,notes,topicId}
    this.persist()
  }
  tick(){
    if(this.active?.status!=='running' || !this.target || this.elapsed<this.target)return false
    const a=this.active
    this.commit(()=>{
      if(a.config.mode!=='Pomodoro')return
      const kind=a.kind==='study'?'break':'study'
      const cycle=a.kind==='study'?a.cycle:a.cycle%a.config.cycles+1
      this.active={...a,id:randomUUID(),kind,cycle,segments:[],checkpoint:this.clock.wall(),status:'paused'}
      if(a.config.auto)this.open()
    })
    return true
  }
}


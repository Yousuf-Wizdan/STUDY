import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import { dialog } from 'electron'
import { cloudResult, type CloudCommand, type CloudState } from '../shared/cloud'
import { datePlus, split, studyDay } from '../shared/time'
import type { Snapshot } from '../shared/model'
import type { Database } from './database'

const empty:CloudState={configured:false,user:null,groups:[],selected:null,members:[],logs:[],presence:[],messages:[],invite:null,notice:'',updated:0}
function result<T>(response:{data:T;error:{message:string}|null}):T{
  if(response.error)throw new Error(response.error.message)
  return response.data
}
export class Cloud {
  private client:SupabaseClient|null=null
  private channel:RealtimeChannel|null=null
  private selected:string|null=null
  private state:CloudState={...empty}
  private refreshTimer:ReturnType<typeof setTimeout>|undefined
  private inFlight=false
  constructor(private db:Database,private snapshot:()=>Snapshot,private publish:(state:CloudState)=>void){
    const url=process.env.STUDYLINE_SUPABASE_URL
    const key=process.env.STUDYLINE_SUPABASE_PUBLISHABLE_KEY
    if(url&&key){
      const endpoint=new URL(url)
      if(endpoint.protocol!=='https:'&&!(endpoint.protocol==='http:'&&['localhost','127.0.0.1'].includes(endpoint.hostname)))throw new Error('Use HTTPS for the optional cloud endpoint.')
      this.client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}})
      this.state={...empty,configured:true}
    }
  }
  private async select(id:string|null){
    const client=this.client
    if(!client||this.selected===id)return
    if(this.channel)await client.removeChannel(this.channel)
    this.channel=null
    this.selected=id
    if(!id)return
    const refresh=()=>{
      clearTimeout(this.refreshTimer)
      this.refreshTimer=setTimeout(()=>{void this.refresh().then(this.publish).catch(()=>{})},350)
    }
    const channel=client.channel('studyline-group-'+id)
    for(const table of ['sl_members','sl_live','sl_totals','sl_messages']){
      channel.on('postgres_changes',{event:'*',schema:'public',table,filter:'group_id=eq.'+id},refresh)
    }
    this.channel=channel.subscribe(status=>{if(status==='SUBSCRIBED')refresh()})
  }
  private async refresh(){
    const client=this.client
    const user=this.state.user
    const selected=this.selected
    if(!client||!user)return this.state
    const groups=result(await client.from('sl_groups').select('id,name,public,goal_minutes,owner').order('name').limit(250))
    const current=groups?.find(group=>group.id===selected)??null
    const since=datePlus(studyDay(Date.now(),this.db.settings),-45)
    const filter=selected??'00000000-0000-0000-0000-000000000000'
    const [members,logs,presence,messages]=current?await Promise.all([
      client.from('sl_members').select('user_id,display_name,share_totals,share_live,share_subject').eq('group_id',filter).limit(250).then(result),
      client.from('sl_totals').select('user_id,day,seconds,longest').eq('group_id',filter).gte('day',since).limit(12000).then(result),
      client.from('sl_live').select('user_id,active,subject,elapsed,updated_at').eq('group_id',filter).limit(250).then(result),
      client.from('sl_messages').select('id,user_id,text,created_at').eq('group_id',filter).order('created_at',{ascending:false}).limit(50).then(result)
    ]):[[],[],[],[]]
    if(this.selected!==selected||this.state.user?.id!==user.id)return this.state
    this.state=cloudResult.parse({...this.state,groups,selected:current,members,logs,presence,messages,updated:Date.now()})
    return this.state
  }
  async heartbeat(){
    const client=this.client
    const user=this.state.user
    if(!client||!user||!this.selected||this.inFlight)return
    const group=this.selected
    const member=this.state.members.find(m=>m.user_id===user.id)
    if(!member)return
    this.inFlight=true
    try{
      const state=this.snapshot()
      const active=state.running&&state.active?.kind==='study'
      if(member.share_live||this.state.presence.some(p=>p.user_id===user.id)){
        result(await client.rpc('sl_heartbeat',{group_key:group,is_active:active&&member.share_live,subject_name:member.share_subject&&active?state.data.subjects.find(s=>s.id===state.active?.subjectId)?.name??null:null,elapsed_seconds:active?Math.floor(state.elapsed/1000):0}))
      }
      if(member.share_totals){
        const today=studyDay(Date.now(),state.settings)
        const start=datePlus(today,-30)
        const sessions=state.data.sessions.filter(s=>s.kind==='study'&&s.source==='timer')
        const totals=new Map<string,{seconds:number;longest:number}>()
        for(const slice of split(sessions,state.settings)){
          if(slice.date<start||slice.date>today)continue
          const entry=totals.get(slice.date)??{seconds:0,longest:0}
          entry.seconds+=slice.ms/1000
          entry.longest=Math.max(entry.longest,slice.ms/1000)
          totals.set(slice.date,entry)
        }
        const rows=Array.from({length:31},(_,index)=>{
          const day=datePlus(start,index)
          const value=totals.get(day)
          return {group_id:group,user_id:user.id,day,seconds:Math.min(90000,Math.floor(value?.seconds??0)),longest:Math.min(90000,Math.floor(value?.longest??0))}
        })
        const changed=rows.filter(row=>{const old=this.state.logs.find(l=>l.user_id===row.user_id&&l.day===row.day);return old?row.seconds!==old.seconds||row.longest!==old.longest:row.seconds>0})
        if(changed.length)result(await client.from('sl_totals').upsert(changed))
      }
    }finally{this.inFlight=false}
  }
  async command(command:CloudCommand){
    const client=this.client
    if(!client||command.kind==='read'&&!this.state.user)return this.state
    this.state={...this.state,notice:''}
    if(command.kind==='signin'||command.kind==='signup'){
      const input={email:command.email,password:command.password}
      const auth=result(command.kind==='signin'?await client.auth.signInWithPassword(input):await client.auth.signUp(input))
      if(!auth.session||!auth.user)return this.state={...this.state,notice:'Confirm your email, then sign in.'}
      this.state={...this.state,user:{id:auth.user.id,email:auth.user.email??command.email}}
      return this.refresh()
    }
    const user=this.state.user
    if(!user)throw new Error('Sign in first.')
    if(command.kind==='signout'){
      await this.select(null)
      const {error}=await client.auth.signOut({scope:'local'})
      if(error)throw error
      return this.state={...empty,configured:true}
    }
    if(command.kind==='create'){
      const id=result(await client.rpc('sl_create_group',{group_name:command.name,is_public:command.public,goal:command.goal}))
      await this.select(String(id))
    }
    if(command.kind==='join'){
      const id=result(await client.rpc('sl_join_group',{join_key:command.key}))
      await this.select(String(id))
    }
    if(command.kind==='select'){this.state={...this.state,invite:null};await this.select(command.id)}
    if(command.kind==='upload'){
      if(this.snapshot().active)throw new Error('Finish the active interval before uploading.')
      result(await client.from('sl_backups').upsert({user_id:user.id,payload:this.db.export()}))
      return this.state={...this.state,notice:'Uploaded your local records.'}
    }
    if(command.kind==='download'){
      const row=result(await client.from('sl_backups').select('payload').eq('user_id',user.id).single())
      const response=await dialog.showMessageBox({type:'warning',buttons:['Cancel','Replace local records'],cancelId:0,defaultId:0,message:'Replace local records and settings with your cloud backup?'})
      if(response.response===1){
        if(this.snapshot().active)throw new Error('Finish the active session before restoring.')
        this.db.restore(row?.payload)
        this.state={...this.state,notice:'Restored your cloud backup.'}
      }
      return this.state
    }
    if(command.kind==='erase'){
      const response=await dialog.showMessageBox({type:'warning',buttons:['Cancel','Delete cloud backup'],cancelId:0,defaultId:0,message:'Delete your personal cloud backup?'})
      if(response.response===1){result(await client.from('sl_backups').delete().eq('user_id',user.id));this.state={...this.state,notice:'Deleted your cloud backup.'}}
      return this.state
    }
    const group=this.selected
    if(command.kind==='share'&&group){
      result(await client.rpc('sl_set_sharing',{group_key:group,member_name:command.name,totals:command.totals,live:command.live,subjects:command.subject}))
      await this.refresh()
      await this.heartbeat()
    }
    if(command.kind==='message'&&group)result(await client.from('sl_messages').insert({group_id:group,user_id:user.id,text:command.text}))
    if(command.kind==='invite'&&group)this.state={...this.state,invite:String(result(await client.rpc('sl_invite',{group_key:group})))}
    if(command.kind==='leave'&&group){
      result(await client.rpc('sl_leave',{group_key:group}))
      await this.select(null)
      this.state={...this.state,invite:null}
    }
    return this.refresh()
  }
}


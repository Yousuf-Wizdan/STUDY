import { browserSettings, type BrowserSettings } from '../../extension/core/contract'
import type { CloudCommand, CloudState } from './cloud'
import { z } from 'zod'

export const id = z.string().min(1).max(80)
const name = z.string().trim().min(1).max(160)
const note = z.string().max(12000)
export const day = z.iso.date()
const minute = z.number().int().min(0).max(1440)
const stamp = z.number().int().min(0).max(4102444800000)
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
export const categories = ['Lectures','New syllabus','Problem solving','PYQ practice','Revision','Mock tests','Mathematics','Aptitude']
export const subject = z.object({id,name,color,code:z.string().max(12),target:minute,archived:z.boolean(),order:z.number().int()})
export const task = z.object({id,name,subjectId:id.nullable(),topicId:id.nullable(),date:day,start:minute,duration:minute.min(10),done:z.boolean(),priority:z.enum(['Low','Normal','High']),repeat:z.enum(['None','Daily','Weekly']),notes:note,deadline:day.nullable().optional(),checklist:z.array(z.object({text:name,done:z.boolean()})).max(100).optional()}).refine(t=>t.start+t.duration<=1440,'Block must end by midnight')
export const exam = z.object({id,name,date:day,score:z.number().min(0).max(100),notes:note})
export const topic = z.object({id,name,examId:id,subjectId:id.nullable(),chapter:name,estimate:minute,done:z.boolean(),revisions:z.array(day).max(1000),pyq:z.boolean()})
export const mock = z.object({id,examId:id,name,date:day,score:z.number().min(0).max(100),notes:note})
export const dailyNote = z.object({id:day,text:note})
export const interruption = z.object({id,at:stamp,app:name})
export const segment = z.object({start:stamp,ms:z.number().int().min(1).max(604800000)})
const link = {subjectId:id,taskId:id.nullable(),topicId:id.nullable(),category:name,notes:note}
export const session = z.object({id,...link,kind:z.enum(['study','break']),source:z.enum(['timer','manual']),segments:z.array(segment).min(1).max(5000)})
export const config = z.object({mode:z.enum(['Stopwatch','Countdown','Pomodoro']),work:minute.min(1),short:minute.min(1),long:minute.min(1),cycles:z.number().int().min(1).max(30),auto:z.boolean()})
export const activeSchema = z.object({id,...link,kind:z.enum(['study','break']),segments:z.array(segment).max(5000),status:z.enum(['running','paused','interrupted']),checkpoint:stamp,config,cycle:z.number().int().min(1).max(30)})
const shortcut = z.string().max(80).regex(/^[\w+ -]*$/)
export const focusLists=z.object({
  apps:z.array(z.string().trim().min(1).max(255).regex(/^[^\\/:*?"<>|\r\n]+$/, 'Use executable names only.')).max(100),
  sites:z.array(z.string().trim().max(2048).refine(value=>{
    try{
      const url=new URL(value)
      return url.protocol==='https:'&&!url.username&&!url.password&&!!url.hostname&&!url.hostname.includes('*')
    }catch{return false}
  },'Enter a full HTTPS address without credentials or wildcards.')).max(30)
})
export type FocusLists=z.infer<typeof focusLists>
export const settingsSchema = z.object({
  illustrated:z.boolean().optional(),theme:z.enum(['Dark','Light','OLED','System']),scene:z.enum(['meadow','moonlit','nook','gwen']).nullable().default(null),accent:z.enum(['Mochi','Teal','Blue','Violet']),font:z.enum(['Default','Large']),zone:z.string().max(80).refine(zone=>{try{new Intl.DateTimeFormat('en',{timeZone:zone});return true}catch{return false}}),
  rollover:z.number().int().min(0).max(1439),daily:minute,weekly:z.number().int().min(0).max(10080),idle:minute,notify:z.boolean(),sound:z.boolean(),tray:z.boolean(),startup:z.boolean(),top:z.boolean(),opacity:z.number().min(.5).max(1),wake:z.boolean(),clock:z.boolean(),backup:z.boolean(),collapsed:z.boolean(),sections:z.array(z.enum(['subjects','tasks','week','exams','history'])).max(5),
  shortcuts:z.object({timer:shortcut,mini:shortcut,main:shortcut,focus:shortcut}),policy:z.enum(['Off','Monitor','Warning','Strict']),appList:z.string().max(5000),listMode:z.enum(['Blacklist','Whitelist']),config
})
export const defaults: Settings = {theme:'Light',scene:null,accent:'Mochi',font:'Default',zone:'Asia/Kolkata',rollover:240,daily:480,weekly:2400,idle:0,notify:true,sound:false,tray:true,startup:false,top:true,opacity:1,wake:false,clock:false,backup:true,collapsed:false,sections:['subjects','tasks','week','exams','history'],shortcuts:{timer:'Ctrl+Shift+Space',mini:'Ctrl+Shift+T',main:'Ctrl+Shift+Y',focus:'Ctrl+Shift+F'},policy:'Off',appList:'',listMode:'Blacklist',config:{mode:'Stopwatch',work:25,short:5,long:15,cycles:4,auto:false}}
export const schemas = {subjects:subject,tasks:task,exams:exam,topics:topic,mocks:mock,notes:dailyNote,sessions:session,interruptions:interruption}
export const dataSchema = z.object({subjects:z.array(subject),tasks:z.array(task),exams:z.array(exam),topics:z.array(topic),mocks:z.array(mock),notes:z.array(dailyNote),sessions:z.array(session),interruptions:z.array(interruption)})
export const backupSchema = z.object({version:z.literal(1),settings:settingsSchema,data:dataSchema})
export const payload = z.object(link)
export const collection = z.enum(['subjects','tasks','exams','topics','mocks','notes','sessions','interruptions'])
const put = z.discriminatedUnion('table',[
  z.object({table:z.literal('subjects'),value:subject}),z.object({table:z.literal('tasks'),value:task}),z.object({table:z.literal('exams'),value:exam}),
  z.object({table:z.literal('topics'),value:topic}),z.object({table:z.literal('mocks'),value:mock}),z.object({table:z.literal('notes'),value:dailyNote}),z.object({table:z.literal('sessions'),value:session})
])
export const commandSchema = z.discriminatedUnion('kind',[
  z.object({kind:z.literal('put'),entry:put}),z.object({kind:z.literal('remove'),table:collection,id}),z.object({kind:z.literal('settings'),value:settingsSchema}),
  z.object({kind:z.literal('start'),value:payload}),z.object({kind:z.literal('toggle')}),z.object({kind:z.literal('finish')}),z.object({kind:z.literal('annotate'),category:name,notes:note,topicId:id.nullable()}),z.object({kind:z.literal('recover'),action:z.enum(['resume','keep','finish','discard']),addMinutes:z.number().min(0).max(1440).optional()}),
  z.object({kind:z.literal('browser-settings'),value:browserSettings}),
  z.object({kind:z.literal('enable-focus'),sessionId:id,lists:focusLists,browserApp:z.enum(['chrome','msedge']).optional()}),
  z.object({kind:z.literal('exit-focus')}),z.object({kind:z.literal('open-site'),index:z.number().int().nonnegative()}),
  z.object({kind:z.literal('window'),action:z.enum(['mini','main','focus','close-mini','expand-mini','palette'])}),
  z.object({kind:z.literal('export-report'),start:day,end:day,subject:z.string().max(80),category:z.string().max(160)}),
  z.object({kind:z.literal('file'),action:z.enum(['backup','restore','csv','ics-export','ics-import','sqlite','sqlite-restore','clear','pick-app'])})
])
export type Command = z.infer<typeof commandSchema>
export type Data = z.infer<typeof dataSchema>
export type Table = keyof Data
export type Settings = z.infer<typeof settingsSchema>
export type Active = z.infer<typeof activeSchema>
export type Session = z.infer<typeof session>
export type Subject = z.infer<typeof subject>
export type Task = z.infer<typeof task>
export type Exam = z.infer<typeof exam>
export type Topic = z.infer<typeof topic>
export type Mode = Settings['config']['mode']
export type Start = z.infer<typeof payload>
export type BrowserStatus={apps:string[];settings:BrowserSettings;status:'off'|'connected'|'disconnected'|'unavailable'}
export type Snapshot = {browser:BrowserStatus;data:Data;settings:Settings;active:Active|null;elapsed:number;running:boolean;target:number;focus:boolean;focusLists:FocusLists;guard:'off'|'starting'|'active'|'failed';shortcutErrors:string[]}
export interface Desktop {
  pairingKey():Promise<string>
  read():Promise<Snapshot>
  command(command:Command):Promise<Snapshot>
  watch(listener:(snapshot:Snapshot)=>void):()=>void
  palette(listener:()=>void):()=>void
  cloud(command:CloudCommand):Promise<CloudState>
  watchCloud(listener:(state:CloudState)=>void):()=>void
}

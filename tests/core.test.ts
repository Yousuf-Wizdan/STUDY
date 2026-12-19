import { afterEach, describe, expect, it } from 'vitest'
import { Database } from '../src/main/database'
import { Timer } from '../src/main/timer'
import { commandSchema, defaults, settingsSchema } from '../src/shared/model'
import { split, studyDay, total, wallTime } from '../src/shared/time'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const cleanups:Array<()=>void>=[]
it('loads pre-scene settings without replacing the saved theme or accent',()=>{
  const legacy=Object.fromEntries(Object.entries(defaults).filter(([key])=>key!=='scene'))
  const settings=settingsSchema.parse({...legacy,theme:'Light',accent:'Violet'})
  expect(settings.scene).toBeNull()
  expect(settings.theme).toBe('Light')
  expect(settings.accent).toBe('Violet')
})
afterEach(()=>{while(cleanups.length)cleanups.pop()?.()})
function setup(){
  const folder=mkdtempSync(join(tmpdir(),'studyline-test-'))
  const path=join(folder,'study.sqlite')
  const db=new Database(path)
  cleanups.push(()=>rmSync(folder,{recursive:true,force:true}),()=>db.sql.close())
  let wall=Date.UTC(2026,11,15)
  let mono=0
  const clock={wall:()=>wall,mono:()=>mono}
  const timer=new Timer(db,clock)
  const step=(ms:number,wallMs=ms)=>{mono+=ms;wall+=wallMs}
  for(const id of ['cs','math'])db.put('subjects',{id,name:id,code:id,color:'#70d9c9',target:60,archived:false,order:0})
  const input={subjectId:'cs',taskId:null,topicId:null,category:'Revision',notes:''}
  return {db,timer,step,input,path,clock}
}
it('accepts only executable names and HTTPS sites for interval limits',()=>{
  const input=(apps:string[],sites:string[])=>commandSchema.safeParse({kind:'enable-focus',sessionId:'study',lists:{apps,sites}})
  expect(input([],[]).success).toBe(true)
  expect(input(['Notes.exe'],['https://school.example/lesson']).success).toBe(true)
  expect(input(['C:/Notes.exe'],[]).success).toBe(false)
  for(const site of ['https://*.example','https://school.example@other.example','http://example.com','file:///tmp','javascript:alert(1)']){
    expect(input([],[site]).success).toBe(false)
  }
})
describe('study timer',()=>{
  it('tracks hours without ticks, ignores wall clock changes and excludes pauses',()=>{
    const {db,timer,step,input}=setup()
    timer.start(input)
    step(9*3600000)
    timer.pause()
    step(3600000)
    timer.toggle()
    step(12000,-5*3600000)
    expect(timer.elapsed).toBe(9*3600000+12000)
    timer.finish()
    expect(total(db.data().sessions[0].segments)).toBe(9*3600000+12000)
    expect(db.data().sessions[0].segments).toHaveLength(2)
    expect(db.active).toBeNull()
  })
  it('atomically switches subjects and makes repeated finish safe',()=>{
    const {db,timer,step,input}=setup()
    timer.start(input);step(48000);timer.start({...input,subjectId:'math'})
    step(82000);timer.finish();timer.finish()
    expect(db.data().sessions.map(s=>[s.subjectId,total(s.segments)])).toEqual([['cs',48000],['math',82000]])
  })
  it('reopens persisted state and excludes an uncertain interruption',()=>{
    const {db,timer,input,step,path,clock}=setup()
    timer.start(input);step(54000);timer.checkpoint();step(3600000)
    const reopened=new Database(path)
    try{
      const recovered=new Timer(reopened,clock)
      expect(recovered.active?.status).toBe('interrupted')
      expect(recovered.elapsed).toBe(54000)
      recovered.recover('resume');step(6000);recovered.finish()
      expect(total(db.data().sessions[0].segments)).toBe(60000)
    }finally{reopened.sql.close()}
  })
  it('pauses at suspend and only credits a requested part of the sleep gap',()=>{
    const {db,timer,step,input}=setup()
    timer.start(input);step(45000);timer.pause(true);step(3600000)
    timer.recover('keep',2);step(15000);timer.finish()
    expect(total(db.data().sessions[0].segments)).toBe(180000)
  })
  it('caps a Pomodoro at its target and stores breaks separately',()=>{
    const {db,timer,step,input}=setup()
    db.settings={...defaults,config:{...defaults.config,mode:'Pomodoro',work:1,short:1,auto:true}}
    timer.start(input);step(65000);expect(timer.tick()).toBe(true)
    step(70000);expect(timer.tick()).toBe(true)
    expect(db.data().sessions.map(s=>[s.kind,total(s.segments)])).toEqual([['study',60000],['break',60000]])
    expect(timer.active?.kind).toBe('study')
  })
})
describe('reporting and storage',()=>{
  it('keeps civil midnight in the same study day and splits at the configured rollover',()=>{
    const {db,timer,step,input}=setup()
    timer.start(input);step(9*3600000);timer.finish()
    const settings={zone:'UTC',rollover:240}
    expect(studyDay(Date.UTC(2026,11,15),settings)).toBe('2026-12-14')
    expect(split(db.data().sessions,settings).map(s=>[s.date,s.ms/3600000])).toEqual([['2026-12-14',4],['2026-12-15',5]])
  })
  it('uses local rollover across a daylight saving transition',()=>{
    const settings={zone:'America/New_York',rollover:240}
    const rollover=wallTime('2026-03-08',240,settings.zone)
    expect(studyDay(rollover-1,settings)).toBe('2026-03-07')
    expect(studyDay(rollover,settings)).toBe('2026-03-08')
  })
  it('keeps records when restore input is invalid or duplicated',()=>{
    const {db}=setup()
    const backup=db.export()
    expect(()=>db.restore({...backup,data:{...backup.data,subjects:[backup.data.subjects[0],backup.data.subjects[0]]}})).toThrow('duplicate')
    expect(()=>db.restore({...backup,settings:{...backup.settings,zone:'Invalid/timezone'}})).toThrow()
    expect(db.data().subjects).toHaveLength(2)
    db.remove('subjects','cs');db.restore(backup)
    expect(db.data().subjects).toHaveLength(2)
    expect(db.sql.prepare('PRAGMA integrity_check').get()?.integrity_check).toBe('ok')
  })
  it('stores tasks and syllabus progress and rejects an invalid planner interval',()=>{
    const {db}=setup()
    const task={id:'block',name:'Graphs',subjectId:'cs',topicId:'topic',date:'2026-12-15',start:540,duration:60,done:false,priority:'High',repeat:'None',notes:''}
    expect(()=>db.put('tasks',{...task,start:1430})).toThrow()
    db.put('tasks',task)
    db.put('topics',{id:'topic',examId:'exam',name:'Graphs',subjectId:'cs',chapter:'Algorithms',estimate:120,done:true,revisions:['2026-12-15'],pyq:true})
    expect(db.data().topics[0].done).toBe(true)
    expect(db.data().tasks[0].topicId).toBe('topic')
  })
  it('rejects unknown IPC actions and malformed commands',()=>{
    expect(commandSchema.safeParse({kind:'exec',value:'anything'}).success).toBe(false)
    expect(commandSchema.safeParse({kind:'window',action:'anything'}).success).toBe(false)
    expect(commandSchema.safeParse({kind:'start',value:{subjectId:'cs'}}).success).toBe(false)
  })
})

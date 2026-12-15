import { expect, it } from 'vitest'
import { defaults, type Session, type Task } from '../src/shared/model'
import { summarize, tasksOn } from '../src/shared/report'
import { wallTime } from '../src/shared/time'
const plan:Task={id:'graphs',name:'Graphs',subjectId:'algo',topicId:null,date:'2026-12-14',start:540,duration:60,done:false,priority:'Normal',repeat:'Daily',notes:''}
it('computes goals from recorded study while retaining break and plan time',()=>{
  const settings={...defaults,daily:120,zone:'Asia/Kolkata'}
  const study:Session={id:'one',kind:'study',source:'timer',subjectId:'algo',taskId:plan.id,topicId:null,category:'PYQ practice',notes:'',segments:[{start:wallTime('2026-12-15',540,settings.zone),ms:3600000}]}
  const rest:Session={...study,id:'break',kind:'break',segments:[{start:wallTime('2026-12-15',600,settings.zone),ms:300000}]}
  const report=summarize([study,rest],[plan],settings,'2026-12-15','2026-12-16','algo','PYQ practice')
  expect(report.days).toEqual([
    {date:'2026-12-15',study:3600000,breaks:300000,longest:3600000,plan:3600000,cumulative:3600000,goal:50},
    {date:'2026-12-16',study:0,breaks:0,longest:0,plan:3600000,cumulative:3600000,goal:0}
  ])
})
it('materializes recurring blocks once and honors a skipped occurrence',()=>{
  const occurrence=tasksOn([plan],'2026-12-15')[0]
  expect(occurrence.date).toBe('2026-12-15')
  expect(tasksOn([plan,{...occurrence,done:true}],'2026-12-15')).toHaveLength(1)
  expect(tasksOn([plan,{...occurrence,notes:'Skipped occurrence'}],'2026-12-15')).toHaveLength(0)
  expect(tasksOn([plan],'2026-12-16')).toHaveLength(1)
})


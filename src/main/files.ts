import { app, dialog } from 'electron'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile, readFile, stat, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { wallTime } from '../shared/time'
import { Database } from './database'
import { day, task, type Command } from '../shared/model'
import { summarize } from '../shared/report'
import { daysBetween } from '../shared/time'

const csvCell=(value:string|number)=>'"'+String(value).replace(/^[=+\-@\t\r\n]/,"'$&").replaceAll('"','""')+'"'
const escapeICS=(s:string)=>s.replaceAll('\\','\\\\').replace(/\r?\n/g,'\\n').replaceAll(',','\\,').replaceAll(';','\\;')
const utc=(ms:number)=>new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g,'')
const uid=(value:string)=>'ics-'+value.slice(0,76)
export async function autoBackup(db:Database){
  if(!db.settings.backup)return
  const folder=join(app.getPath('userData'),'backups')
  await mkdir(folder,{recursive:true})
  try{await writeFile(join(folder,new Date().toISOString().slice(0,10)+'.json'),JSON.stringify(db.export()),{flag:'wx'})}
  catch(error){if(!(error instanceof Error && 'code' in error && error.code==='EEXIST'))throw error}
  const days=(await readdir(folder)).filter(name=>/^\d{4}-\d\d-\d\d\.json$/.test(name)).sort()
  await Promise.all(days.slice(0,-14).map(name=>unlink(join(folder,name))))
}
export async function fileAction(action:string,db:Database,isActive:()=>boolean){
  if(action==='clear'){
    const answer=await dialog.showMessageBox({type:'warning',buttons:['Cancel','Delete records'],defaultId:0,cancelId:0,message:'Delete all local study records?',detail:'Existing backups are kept.'})
    if(answer.response===1){if(isActive())throw new Error('Finish the active session first.');db.restore({...db.export(),data:{subjects:[],tasks:[],exams:[],topics:[],mocks:[],notes:[],sessions:[],interruptions:[]}})}
    return
  }
  if(action==='pick-app'){
    const picked=await dialog.showOpenDialog({title:'Select an application executable',properties:['openFile'],filters:[{name:'Windows executables',extensions:['exe']}]})
    const exe=picked.filePaths[0]?.split(/[\\/]/).at(-1)
    if(exe)db.settings={...db.settings,appList:[...new Set([...db.settings.appList.split(/\r?\n/).filter(Boolean),exe])].join('\n')}
    return
  }
  const reading=['restore','sqlite-restore','ics-import'].includes(action)
  const ext=action.includes('ics')?'ics':action.includes('sqlite')?'sqlite':action==='csv'?'csv':'json'
  if(reading){
    const picked=await dialog.showOpenDialog({properties:['openFile'],filters:[{name:ext.toUpperCase(),extensions:[ext]}]})
    const path=picked.filePaths[0]
    if(!path)return
    if((await stat(path)).size>32*1024*1024)throw new Error('Import exceeds 32 MB.')
    if(action==='ics-import'){
      const text=(await readFile(path,'utf8')).replace(/\r?\n[ \t]/g,'')
      const events=[...text.matchAll(/BEGIN:VEVENT\r?\n([\s\S]*?)END:VEVENT/g)]
      if(!events.length || events.length>10000)throw new Error('Choose an ICS file with up to 10,000 events.')
      const tasks=events.map(event=>{
        const field=(key:string)=>event[1].match(new RegExp('^'+key+'(?:;[^:\\r\\n]+)?:([^\\r\\n]+)','m'))?.[1]
        const start=field('DTSTART')?.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?$/)
        if(!start)throw new Error('An event has an unsupported start date.')
        let date=day.parse(start.slice(1,4).join('-'))
        let minute=Number(start[4]??0)*60+Number(start[5]??0)
        if(start[6]==='Z'){
          const local=new Intl.DateTimeFormat('sv-SE',{timeZone:db.settings.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(wallTime(date,minute,'UTC'))
          date=local.slice(0,10)
          minute=Number(local.slice(11,13))*60+Number(local.slice(14,16))
        }
        minute=Math.min(1430,Math.floor(minute/10)*10)
        const end=field('DTEND')
        const rawStart=field('DTSTART')
        const parseStamp=(s:string)=>Date.UTC(Number(s.slice(0,4)),Number(s.slice(4,6))-1,Number(s.slice(6,8)),Number(s.slice(9,11)),Number(s.slice(11,13)))
        const minutes=end&&rawStart&&end.includes('T')?(parseStamp(end)-parseStamp(rawStart))/60000:30
        const name=(field('SUMMARY')??'Calendar event').replace(/\\([,;\\])/g,'$1').slice(0,160)
        return task.parse({id:uid(field('UID')??randomUUID()),name,date,start:minute,duration:Math.min(1440-minute,Math.max(10,Math.round(minutes/10)*10)),subjectId:null,topicId:null,done:false,priority:'Normal',repeat:'None',notes:''})
      })
      db.transaction(()=>{for(const entry of tasks)if(!db.has('tasks',entry.id))db.put('tasks',entry)})
      return
    }
    const answer=await dialog.showMessageBox({type:'warning',buttons:['Cancel','Replace records'],defaultId:0,cancelId:0,message:'Replace your records and settings with this backup?'})
    if(answer.response!==1)return
    if(isActive())throw new Error('Finish the active session before restoring.')
    if(action==='restore'){db.restore(JSON.parse(await readFile(path,'utf8')));return}
    const source=new DatabaseSync(path,{readOnly:true})
    try{
      if(source.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok')throw new Error('SQLite integrity check failed.')
      const settings=source.prepare("SELECT value FROM app_state WHERE key='settings'").get()?.value
      const data=db.export().data
      for(const table of Object.keys(data))Object.assign(data,{[table]:source.prepare('SELECT value FROM records WHERE table_name=?').all(table).map(row=>JSON.parse(String(row.value)))})
      db.restore({version:1,settings:settings?JSON.parse(String(settings)):db.settings,data})
    }finally{source.close()}
    return
  }
  const output=await dialog.showSaveDialog({defaultPath:'Studyline-'+new Date().toISOString().slice(0,10)+'.'+ext,filters:[{name:ext.toUpperCase(),extensions:[ext]}]})
  if(!output.filePath)return
  if(action==='sqlite'){
    db.sql.prepare('VACUUM INTO ?').run(output.filePath)
    return
  }
  const data=db.data()
  if(action==='csv'){
    const rows=data.sessions.flatMap(s=>s.segments.map(segment=>[s.id,data.subjects.find(x=>x.id===s.subjectId)?.name??'Deleted subject',s.category,s.kind,s.source,new Date(segment.start).toISOString(),segment.ms,s.notes]))
    await writeFile(output.filePath,'Session,Subject,Category,Kind,Source,Start UTC,Duration ms,Notes\r\n'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n'))
  }else if(action==='ics-export'){
    const events=data.tasks.map(t=>['BEGIN:VEVENT','UID:'+t.id+'@studyline','DTSTAMP:'+utc(Date.now()),'DTSTART:'+utc(wallTime(t.date,t.start,db.settings.zone)),'DTEND:'+utc(wallTime(t.date,t.start+t.duration,db.settings.zone)),'SUMMARY:'+escapeICS(t.name),'END:VEVENT'].join('\r\n'))
    for(const e of data.exams)events.push(['BEGIN:VEVENT','UID:'+e.id+'@studyline','DTSTAMP:'+utc(Date.now()),'DTSTART;VALUE=DATE:'+e.date.replaceAll('-',''),'SUMMARY:'+escapeICS(e.name),'END:VEVENT'].join('\r\n'))
    await writeFile(output.filePath,['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Studyline//Planner//EN',...events,'END:VCALENDAR',''].join('\r\n'))
  }else await writeFile(output.filePath,JSON.stringify(db.export(),null,2))
}


export async function exportReport(db:Database,command:Extract<Command,{kind:'export-report'}>){
  const span=daysBetween(command.start,command.end)+1
  if(span<1||span>3660)throw new Error('Choose a report range between 1 and 3,660 days.')
  const output=await dialog.showSaveDialog({defaultPath:'Studyline-report-'+command.start+'.csv',filters:[{name:'CSV',extensions:['csv']}]})
  if(!output.filePath)return
  const data=db.data()
  const report=summarize(data.sessions,data.tasks,db.settings,command.start,command.end,command.subject,command.category)
  const rows=report.days.map(d=>[d.date,d.plan,d.study,d.breaks,d.longest,d.cumulative,d.goal===null?'':d.goal.toFixed(2)])
  await writeFile(output.filePath,'Date,Planned ms,Study ms,Break ms,Longest focus ms,Cumulative study ms,Goal percent\r\n'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n'))
}
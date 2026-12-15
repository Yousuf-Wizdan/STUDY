import { Temporal } from '@js-temporal/polyfill'
import type { Session, Settings } from './model'
type ClockSettings = Pick<Settings,'zone'|'rollover'>
const dayMs = 86400000
export const datePlus = (date:string, days:number) => Temporal.PlainDate.from(date).add({days}).toString()
export const wallTime = (date:string, minute:number, zone:string) =>
  Temporal.PlainDate.from(date).toPlainDateTime().add({minutes:minute}).toZonedDateTime(zone).epochMilliseconds
export function studyDay(at:number, settings:ClockSettings) {
  const local = Temporal.Instant.fromEpochMilliseconds(at).toZonedDateTimeISO(settings.zone)
  const date = local.toPlainDate().toString()
  return at < wallTime(date,settings.rollover,settings.zone) ? datePlus(date,-1) : date
}
export const total = (segments:Session['segments']) => segments.reduce((sum,s)=>sum+s.ms,0)
export const display = (ms:number) => {
  const sec = Math.floor(Math.max(0,ms)/1000)
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function duration(ms:number) {
  const mins=Math.floor(ms/60000)
  const hours=Math.floor(mins/60)
  return hours ? hours+'h '+mins%60+'m' : mins ? mins+'m' : ms>=1000 ? Math.floor(ms/1000)+'s' : ms>0 ? '<1s' : '0m'
}
export const localTime = (at:number,zone:string) => new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(at)
export function split(sessions:Session[],settings:ClockSettings) {
  return sessions.flatMap(session=>session.segments.flatMap(segment=>{
    let cursor=segment.start
    const end=cursor+segment.ms
    const slices=[]
    while(cursor<end){
      const date=studyDay(cursor,settings)
      const stop=Math.min(end,wallTime(datePlus(date,1),settings.rollover,settings.zone))
      slices.push({session,date,start:cursor,ms:stop-cursor})
      cursor=stop
    }
    return slices
  }))
}
export const daysBetween=(a:string,b:string)=> Math.round((Date.parse(b)-Date.parse(a))/dayMs)


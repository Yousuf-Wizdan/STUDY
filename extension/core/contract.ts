import { z } from 'zod'

export const endpoint='127.0.0.1:49723'
export const extensionOrigin='chrome-extension://fieiliejaohjmffbhikigngoicbdellk'
export const pairingKey=z.string().regex(/^[a-f0-9]{64}$/)
export const heartbeat=20_000
export const lifetime=45_000
const stamp=z.int().nonnegative()
const ids=z.array(z.string().regex(/^[\w-]{1,128}$/)).max(500)
export const browserSettings=z.strictObject({
  enabled:z.boolean(),
  protection:z.enum(['gentle','strict','deep']),
  youtubeStudyMode:z.boolean(),
  blockedDomains:z.array(z.string().min(1).max(253)).max(500),
  approvedVideoIds:ids,
  approvedPlaylistIds:ids
})
export type BrowserSettings=z.infer<typeof browserSettings>
export const initialSettings:BrowserSettings={
  enabled:false,protection:'gentle',youtubeStudyMode:false,
  blockedDomains:[],approvedVideoIds:[],approvedPlaylistIds:[]
}
export const focusState=browserSettings.omit({enabled:true}).extend({
  version:z.literal(1),sessionId:z.string().min(1).max(80).nullable(),revision:stamp,
  active:z.boolean(),phase:z.enum(['idle','study','paused','break']),
  subject:z.string().max(160),task:z.string().max(160),endsAt:stamp.nullable()
}).refine(s=>(s.phase==='idle')===(s.sessionId===null)&&(!s.active||s.phase==='study'))
export type FocusState=z.infer<typeof focusState>
export type BlockReason='blocked-domain'|'youtube-unapproved'|'youtube-shorts'|'youtube-live'|'youtube-feed'
export type BlockContext={sessionId:string;tabId:number;url:string;reason:BlockReason;createdAt:number}
export type PolicyDecision={action:'allow'}|{action:'block';reason:BlockReason}
export type YouTubeEvidence={
  videoId?:string
  verifiedPlaylistVideoIds?:Record<string,string[]>
  isLive?:boolean
  isShort?:boolean
}
export type InterventionActions={
  returnToStudy():Promise<void>
  requestUnlock():Promise<void>
  saveForLater():Promise<void>
}

export const proof=z.strictObject({nonce:pairingKey,mac:pairingKey})
export const envelope=z.strictObject({iv:z.string().regex(/^[a-f0-9]{24}$/),body:z.string().max(1_000_000)})
export const update=z.strictObject({state:focusState,expires:stamp})
export type Update=z.infer<typeof update>
export function validUpdate(next:Update,revision:number,now:number){
  return next.state.revision>revision&&next.expires>now&&next.expires<=now+lifetime
}
export function protecting(state:FocusState,now=Date.now()){
  return state.active&&state.phase==='study'&&(state.endsAt===null||state.endsAt>now)
}

import { expect, it, vi } from 'vitest'
import { focusState, initialSettings, lifetime, protecting, validUpdate, type FocusState } from '../extension/core/contract'
import { dispatchNavigation, evaluate, type Modules } from '../extension/core/registry'
import { FocusSession } from '../src/main/focus'
import { project } from '../src/main/companion'
import { defaults, type Active, type Data } from '../src/shared/model'

it('requires both interval consent and the selected browser connection for a temporary exception',()=>{
  const lists={apps:['Notes.exe'],sites:[]}
  const normal=new FocusSession('a',lists)
  const paired=new FocusSession('a',lists,'chrome')
  expect(normal.allowsApp('chrome',1,['chrome'])).toBe(false)
  expect(paired.allowsApp('Chrome',1,['chrome'])).toBe(true)
  expect(paired.allowsApp('chrome',1,[])).toBe(false)
  expect(paired.allowsApp('msedge',1,['chrome','msedge'])).toBe(false)
  expect(paired.allowsApp('Notes',1,[])).toBe(true)
  expect(lists.apps).toEqual(['Notes.exe'])
})

const active:Active={
  id:'a',subjectId:'s',taskId:null,topicId:null,category:'Revision',notes:'private',
  config:defaults.config,checkpoint:0,segments:[],cycle:1,status:'running',kind:'study'
}
const data:Data={
  subjects:[{id:'s',name:'Math',color:'#000000',code:'M',order:0,archived:false,target:0}],
  sessions:[],tasks:[],topics:[],exams:[],mocks:[],notes:[],interruptions:[]
}
const prefs={...initialSettings,enabled:true,youtubeStudyMode:true}
const study=project({active,data,elapsed:1000,target:60000},prefs,10,5000)
it('projects only the linked study labels and the remaining deadline',()=>{
  expect(study).toMatchObject({sessionId:'a',phase:'study',active:true,subject:'Math',task:'',endsAt:64000})
  expect(study).not.toHaveProperty('notes')
  expect(protecting(study,63999)).toBe(true)
  expect(protecting(study,64000)).toBe(false)
  expect(project({active,data,elapsed:0,target:0},initialSettings,11,0)).toMatchObject({active:false,endsAt:null})
})
it('releases on idle, pause, interruption and break',()=>{
  for(const current of [null,{...active,status:'paused'},{...active,status:'interrupted'},{...active,kind:'break'}] as const){
    const state=project({active:current,data,elapsed:0,target:60000},prefs,11,100)
    expect(state.active).toBe(false)
    expect(state.phase).toBe(!current?'idle':current.kind==='break'?'break':'paused')
  }
})
it('rejects malformed, oversized and contradictory updates',()=>{
  expect(focusState.parse(study)).toEqual(study)
  for(const patch of [{sessionId:null},{phase:'break'},{version:2},{revision:-1},{task:'x'.repeat(161)},
    {approvedVideoIds:['?']},{blockedDomains:Array(501).fill('example.org')},{command:'open'}]){
    expect(focusState.safeParse({...study,...patch}).success).toBe(false)
  }
})
it('never refreshes a lease from duplicate, older, expired or far-future messages',()=>{
  const next={state:study,expires:100+lifetime}
  expect(validUpdate(next,9,100)).toBe(true)
  expect(validUpdate(next,10,100)).toBe(false)
  expect(validUpdate(next,11,100)).toBe(false)
  expect(validUpdate(next,9,next.expires)).toBe(false)
  expect(validUpdate(next,9,99)).toBe(false)
})
it('runs registered policies only when applicable and a block handler exists',()=>{
  const state:FocusState={...study,endsAt:null}
  const url='https://example.com/'
  const evaluateYouTube=vi.fn<NonNullable<Modules['evaluateYouTube']>>(()=>({action:'block',reason:'youtube-feed'}))
  const features:Modules={evaluateYouTube,onBlock:vi.fn()}
  expect(evaluate({},url,state)).toEqual({action:'allow'})
  expect(evaluate({evaluateYouTube},url,state)).toEqual({action:'allow'})
  for(const patch of [{active:false},{youtubeStudyMode:false},{endsAt:1}]){
    expect(evaluate(features,url,{...state,...patch})).toEqual({action:'allow'})
  }
  expect(evaluate({...features,evaluateDomain:()=>({action:'block',reason:'blocked-domain'})},url,state).action).toBe('block')
  expect(evaluateYouTube).not.toHaveBeenCalled()
  expect(evaluate(features,url,state,{isLive:true})).toEqual({action:'block',reason:'youtube-feed'})
  expect(evaluateYouTube).toHaveBeenCalledWith(url,state,{isLive:true})
  dispatchNavigation(5,url,state,{},features)
  expect(features.onBlock).toHaveBeenCalledWith({sessionId:'a',tabId:5,url,reason:'youtube-feed',createdAt:expect.any(Number)},state)
  dispatchNavigation(5,url,{...state,active:false},{},features)
  expect(features.onBlock).toHaveBeenCalledTimes(1)
})

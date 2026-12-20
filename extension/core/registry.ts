import { protecting, type BlockContext, type FocusState, type InterventionActions, type PolicyDecision, type YouTubeEvidence } from './contract'

export type Modules<Dependencies=never,Controller=unknown>={
  createUnlockController?(dependencies:Dependencies):Controller
  evaluateDomain?(url:string,state:FocusState):PolicyDecision
  evaluateYouTube?(url:string,state:FocusState,evidence:YouTubeEvidence):PolicyDecision
  mountYouTubeClean?(document:Document,state:FocusState):()=>void
  mountIntervention?(root:HTMLElement,context:BlockContext,state:FocusState,actions:InterventionActions):()=>void
  onBlock?(context:BlockContext,state:FocusState):void
}

export const modules:Modules={}

export function evaluate(features:Modules,url:string,state:FocusState,evidence:YouTubeEvidence={}):PolicyDecision{
  if(protecting(state)&&features.onBlock){
    const domain=features.evaluateDomain?.(url,state)
    if(domain?.action==='block')return domain
    if(state.youtubeStudyMode&&features.evaluateYouTube)return features.evaluateYouTube(url,state,evidence)
  }
  return {action:'allow'}
}

export function dispatchNavigation(tabId:number,url:string,state:FocusState,evidence?:YouTubeEvidence,features=modules){
  const decision=evaluate(features,url,state,evidence)
  if(decision.action==='block'&&state.sessionId){
    features.onBlock?.({sessionId:state.sessionId,tabId,url,reason:decision.reason,createdAt:Date.now()},state)
  }
}

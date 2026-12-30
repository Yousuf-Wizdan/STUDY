const dialogCommands='search scenarios subject free taskmenu add edit plan session notes copy exam newtopic mock analytics stats record limits'.split(' ')
function act(command){
  const [cmd,arg]=command.split(':')
  const id=Number(arg)
  if(cmd==='close')return closeDialog()
  if(dialogCommands.includes(cmd)||(!arg&&['choose','art'].includes(cmd)))return dialogFor(cmd,arg)
  if(modal.open)closeDialog()
  notice.replaceChildren()
  let target
  switch(cmd){
    case 'jot':return jot()
    case 'canceljot':target='jot';break
    case 'design':v=id;gallery=false;break
    case 'gallery':gallery=true;break
    case 'reset':reset('Study day');break
    case 'sample':reset(presets[id]);break
    case 'settings':page='Settings';section='Appearance';target='section:Appearance';break
    case 'page':page=arg;target=command;break
    case 'section':page='Settings';section=arg;timer.layout='main';target=command;break
    case 'tab':tab=arg;page='Progress';target=command;break
    case 'gate':subjects=[...gate];topics=newTopics(false);exam={name:'GATE CSE',day:39};target='add';break
    case 'check':{
      const t=find(id)
      if(timer.task?.id===id&&timer.state!=='idle')return say('Finish this session before changing its task.')
      pending={t,selected};t.done=!t.done
      if(selected===id)selected=null
      say(t.done?'Task complete':'Task reopened',true);break
    }
    case 'undo':if(pending){pending.t.done=!pending.t.done;selected=pending.selected;pending=null}break
    case 'choose':
      if(timer.state!=='idle')return say('Finish your current session first.')
      selected=id;page='Today';target='start';break
    case 'start':if(!current()||live())return;begin(current());target='toggle';break
    case 'freestart':begin({name:'Independent study',s:id,min:50});target='toggle';break
    case 'toggle':if(!live())return;timer.state==='running'?pause():resume();target='toggle';break
    case 'finish':if(!live())return;finish();target='complete';break
    case 'break':takeBreak();target='toggle';break
    case 'complete':case 'later':{
      const t=find(timer.task.id)
      if(cmd==='complete'&&t){pending={t,selected};t.done=true;say('Task complete',true)}
      selected=cmd==='later'?t?.id:null;timer.state='idle';timer.task=null;target='start';break
    }
    case 'focus':case 'mini':case 'restore':
      if(!live())return
      timer.layout=cmd==='restore'||timer.layout===cmd?'main':cmd
      target='toggle';break
    case 'day':day=id;page='Planner';view='Agenda';target='page:Planner';break
    case 'move':
      if(view==='Month'){
        const first=new Date(iso(day).slice(0,8)+'01')
        first.setUTCMonth(first.getUTCMonth()+id)
        day=dayOf(first.toISOString().slice(0,10))
      }else day+=id
      break
    case 'expand':openGroup=openGroup===id?-1:id;break
    case 'topic':topics[id].done=!topics[id].done;topics[id].revised=false;break
    case 'revise':topics[id].revised=!topics[id].revised;break
    case 'art':companion=id;break
  }
  render(target)
  if(['start','freestart','toggle','finish','break'].includes(cmd))document.querySelector('#announce').textContent=statusText()
  if(v===2&&pending?.t.done&&['complete','check'].includes(cmd))celebrate()
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-cmd]')
  if(btn&&!btn.closest('[inert]'))act(btn.dataset.cmd)
})
modal.addEventListener('cancel',e=>{e.preventDefault();closeDialog()})
document.addEventListener('change',e=>{
  const {value,checked,dataset}=e.target
  if(!dataset.change)return
  const [cmd,name]=dataset.change.split(':')
  switch(cmd){
    case 'view':view=value;break
    case 'filter':filter=value;break
    case 'size':large=value==='Large';break
    case 'mode':displayMode=value;break
    case 'timer':mode=value;break
    case 'goal':goal=parseInt(value)*60;break
    case 'showExam':showExam=checked;break
    case 'pref':preferences[name]=checked;break
  }
  if(!modal.open){
    render()
    root.querySelector('[data-change="'+dataset.change+'"]')?.focus({preventScroll:true})
  }
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.querySelector('.quick'))return act('canceljot')
  if(modal.open||e.altKey||e.repeat||e.target.matches('input,textarea,select'))return
  const key=e.key.toLowerCase()
  if(e.ctrlKey||e.metaKey){
    if(key==='k'&&!gallery){e.preventDefault();act('search')}
    return
  }
  if(['1','2','3'].includes(key))return act('design:'+(Number(key)-1))
  if(key==='g')return act('gallery')
  if(gallery)return
  if(key==='escape'&&timer.layout!=='main')return act('restore')
  if(key==='escape'&&page==='Settings')return act('page:Today')
  if(live()&&['r','f','m'].includes(key))return act({r:'toggle',f:'focus',m:'mini'}[key])
  if(timer.layout!=='main')return
  if(key==='n'&&subjects.length)return act('add')
  if(page==='Today'&&timer.state==='idle'&&current()){
    if(key==='r'||(key==='enter'&&!e.target.closest('button,summary'))) {e.preventDefault();return act('start')}
    if(v===1&&['arrowdown','arrowup'].includes(key)){
      e.preventDefault()
      const list=todo()
      act('choose:'+list[(list.indexOf(current())+list.length+(key==='arrowdown'?1:-1))%list.length].id)
    }
  }
})
window.addEventListener('resize',resize)
window.addEventListener('hashchange',()=>{const i=designs.indexOf(location.hash.slice(1));act(i<0?'gallery':'design:'+i)})
setInterval(tick,500)
render()

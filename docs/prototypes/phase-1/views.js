function comparison(){
  const previous=v
  const items=titles.map((title,i)=>{
    v=i
    const preview=shell()
    return `<article><div class="preview"><div class="thumbnail ${designs[i]} ${large?'large':''}" inert>${preview}</div></div>
      <h2><kbd>${i+1}</kbd>${title}${I.ArrowUpRight}</h2><p>${explanations[i]}</p>
      ${b('design:'+i,'','cover','Open '+title)}</article>`
  }).join('')
  v=previous
  return `<main class="gallery"><header>${brand()}<span>Desktop exploration &nbsp; / &nbsp; Phase 1</span></header>
    <section>${line('<h1>Choose a direction</h1>',b('scenarios',I.Layers3+'Sample · '+scenario+I.ChevronDown,'secondary'),'galleryhead')}
    <div class="samples">${items}</div>
    <footer>${I.Keyboard} <span>Use <b>1</b>, <b>2</b> or <b>3</b> to switch in place. Press <b>G</b> for this gallery.</span>
    ${b('reset',I.RotateCcw+' Reset sample')}</footer></section></main>`
}
const brand=()=>`<div class="brand">${book}<span>Studyline</span></div>`
const tools=()=>icon('search','Search','Search · Ctrl K')+icon('settings','Settings','Settings')+icon('gallery','PanelsTopLeft','Compare designs · G')
function nav(){
  const routes=['Today','Planner','Progress'].map((name,i)=>b('page:'+name,I[['SunMedium','CalendarRange','ChartNoAxesColumn'][i]]+`<span>${name}</span>`,page===name?'on':'',name,page===name?'aria-current="page"':'')).join('')
  const back=live()&&page!=='Today'?b('page:Today',I.Timer+'<span data-time>'+digits()+'</span>','return','Return to timer'):''
  return `<header class="nav">${brand()}<nav aria-label="Main">${routes}</nav>${back}
    ${v===2&&subjects.length&&todayTotal()?goalBar():''}<div class="tools">${tools()}</div></header>`
}
function shell(){
  if(timer.layout==='focus')return focusMode()
  if(timer.layout==='mini')return mini()
  const content=page==='Today'?today():page==='Planner'?planner():page==='Progress'?progress():settings()
  return `<div class="shell">${nav()}<main class="workspace" tabindex="-1">${content}</main></div>`
}
function render(target){
  const old=document.querySelector('.workspace')?.scrollTop||0
  const restore=target||document.activeElement?.dataset.cmd
  artId=0
  document.body.className=gallery?'review':designs[v]+' '+(large?'large ':'')+({'Light':'light','Dark':'dark','OLED':'oled'}[displayMode]||'')
  document.title='Studyline · '+(gallery?'Comparison':titles[v]+' · '+page)
  root.innerHTML=gallery?comparison():shell()
  if(gallery)resize()
  else {
    const content=document.querySelector('.workspace')
    if(content&&!target)content.scrollTop=old
    if(restore)root.querySelector('[data-cmd="'+CSS.escape(restore)+'"]')?.focus({preventScroll:true})
  }
  tick()
}
function resize(){
  for(const view of document.querySelectorAll('.thumbnail'))view.style.zoom=view.parentNode.clientWidth/1280
}
const countdown=()=>showExam&&exam&&(exam.day>=0||page==='Progress')?b('exam',I.Flag+`<span>${esc(exam.name)} · ${exam.day===0?'Today':exam.day>0?exam.day+' days left':'Past exam'}</span>`,'exam'):''
function goalBar(){
  return b('analytics',`<span class="meter" style="--amount:${Math.min(100,todayTotal()/60/goal*100)}%"><span class="goaltext"><span class="goalname">Daily goal</span><span><strong data-total>${spent(todayTotal())}</strong> / ${duration(goal)}</span></span><span class="track"></span></span>`,'goal','Study time · Open details')
}
const dateLabel=()=>`<div class="date">${v===0?I.Sun+date(0):'<h1>Today</h1><span>'+date(0)+'</span>'}</div>`
const check=t=>b('check:'+t.id,t.done?I.Check:'','check'+(t.done?' checked':''),(t.done?'Reopen ':'Complete ')+t.name)
const taskName=t=>`<span class="name" title="${esc(t.name)}">${esc(t.name)}</span>`
function queueRow(t,i){
  const content=v===0?taskName(t)+`<span class="subject" title="${esc(subjects[t.s])}">${esc(subjects[t.s])}</span><time>${duration(t.min)}</time>`:
    stack(taskName(t),esc(subjects[t.s])+' · '+duration(t.min))
  const link=b('choose:'+t.id,content,'rowmain','Select '+t.name)
  return `<div class="taskrow">${v===1?'<time>'+t.time+'</time>':''}${v!==1?check(t):''}${link}${v===1?check(t):''}${v===2?'<time>'+t.time+'</time>':''}</div>`
}
function queue(t){
  const list=todo().filter(item=>item!==t).slice(0,3)
  return `<section class="queue">${line('<h2>'+(v===0?'Later today':v===1?'Later today':'Still to do')+'</h2>',v!==1?add():icon('page:Planner','ArrowUpRight','Open Planner'),'qhead')}
  ${list.length?list.map(queueRow).join(''):'<p>No more tasks planned.</p>'}${v===1?add():''}</section>`
}
const startButton=()=>b('start',I.Play+'Start studying'+(v===0?'<kbd>↵</kbd>':''),'primary start')
function hero(t){
  const subject=`<span class="metadata"><span class="subject" title="${esc(subjects[t.s])}">${esc(subjects[t.s])}</span><i></i>${I.Clock3}${duration(t.min)}</span>`
  const title=`<h1 class="headline" title="${esc(t.name)}">${esc(t.name)}</h1>`
  const controls=`<div class="actions">${startButton()}${icon('taskmenu','Ellipsis','Task and timer options')}</div>`
  if(v===0)return `<section class="hero"><div class="eyebrow"><em></em>Up next</div>${title}${subject}${controls}</section>`
  if(v===1)return `<section class="hero"><div class="eyebrow"><em></em>Up next <span>/</span> ${t.time}</div>${title}${subject}${controls}</section>`
  return `<section class="hero">${companion>=0?b('art',portrait(),'portrait','Choose companion'):''}<div class="eyebrow">Up next</div>${title}${subject}${controls}</section>`
}
function today(){
  if(!subjects.length)return `<section class="intro">${v===2?portrait():book}<h1>What are you studying?</h1>
    <p>Start with 11 subjects and 44 topics, or build your own list.</p>
    <div class="actions">${b('gate','Set up GATE CSE'+I.ArrowRight,'primary')}${b('subject',I.Plus+' Custom subject')}</div></section>`
  if(timer.state==='finished')return completion()
  if(live())return active()
  const t=current()
  if(!t)return `<section class="intro">${v===2?portrait('happy'):I.CalendarCheck2}<small>${date(0)}</small>
    <h1>${agenda(0).length?'All caught up.':'What’s first today?'}</h1>
    <div class="actions">${b('add',I.Plus+' Add task','primary')}${b('free','Study without a task'+I.ChevronDown)}</div>
    ${todayTotal()&&v!==2?goalBar():''}</section>`
  const heading=line(dateLabel(),countdown(),'dayhead')
  if(v===1)return `<div class="splitday"><div class="lead">${heading}${hero(t)}${goalBar()}</div>${queue(t)}</div>`
  return `<div class="today">${v===0?line('<div>'+dateLabel()+countdown()+'</div>',goalBar(),'dayhead'):heading}${hero(t)}${queue(t)}</div>`
}
function controls(compact=false){
  const running=timer.state==='running',rest=timer.state==='break'
  const label=running?'Pause':rest?'End break':'Resume'
  return `<div class="actions">${b('toggle',(running?I.Pause:I.Play)+(compact?'':label),'primary',label)}
  ${b('finish',I.Square+(compact?'':'Finish'),'secondary','Finish')}
  ${!compact&&!rest?b('break',I.Coffee+' Break','takebreak','Take a break'):''}</div>`
}
const timeText=()=>`<div class="digits" data-time role="timer">${digits()}</div>`
const identity=()=>`<div class="identity"><span class="subject" title="${esc(subjects[timer.task.s])}">${esc(subjects[timer.task.s])}</span>
  <h2 title="${esc(timer.task.name)}">${esc(timer.task.name)}</h2></div>`
const phase=()=>`<div class="eyebrow"><em></em>${statusText()}${timer.limit&&timer.state!=='break'?' · '+mode:''}</div>`
function active(){
  const actions=`<div class="aux">${b('focus',I.Maximize+' Focus Mode')}${b('mini',I.PictureInPicture2+' Mini Timer')}${icon('session','Ellipsis','Session details')}</div>`
  const art=v===2?portrait(({paused:'paused',running:'studying',break:'break'})[timer.state]):''
  return `<section class="session ${timer.state}">${actions}<div class="stage">${v===1?'<div>'+phase()+timeText()+'</div><div>'+identity()+controls()+'</div>':
    art+phase()+(v===0?timeText()+identity():identity()+timeText())+controls()}</div>${v!==2?goalBar():''}</section>`
}
function focusMode(){
  return `<main class="focus ${timer.state}">${line(b('limits',I.ShieldCheck+' App limits'),b('restore',I.Minimize2+' Exit Focus Mode <kbd>Esc</kbd>'))}
    <section>${phase()}${timeText()}${identity()}${controls()}</section>${goalBar()}</main>`
}
function mini(){
  return `<main class="mini"><section>${line('<strong>'+book+esc(subjects[timer.task.s])+'</strong>',icon('restore','Maximize','Restore Studyline'))}
  ${line('<div>'+timeText()+'<small>'+statusText()+' · '+esc(timer.task.name)+'</small></div>',controls(true))}</section></main>`
}
function completion(){
  const t=timer.task,next=todo().find(x=>x.id!==t.id)
  return `<section class="intro complete">${v===2?portrait('happy'):I.CircleCheck}<div class="eyebrow">Session complete</div>
    <h1>${spent(timer.seconds)} studied</h1>${identity()}
    <div class="actions">${t.id!=null?b('complete',I.Check+' Complete task','primary')+b('later','Continue later'):b('later','Back to Today','primary')}</div>
    ${next?line('<small>Next up</small>',taskName(next)+I.ArrowRight,'suggested'):''}</section>`
}

const panel=(name,body,action='')=>`<section class="panel">${line('<h1>'+name+'</h1>',action,'heading')}${body}</section>`
const tabs=(key,values,value)=>`<nav class="tabs" aria-label="${key}">${values.map(n=>b(key+':'+n,n,n===value?'on':'','','aria-pressed="'+(n===value)+'"')).join('')}</nav>`
function block(t){
  return `<div class="block ${t.done?'done':''}"><time>${t.time}</time>${check(t)}
    ${b('edit:'+t.id,stack(taskName(t),esc(subjects[t.s])+' · '+duration(t.min)),'rowmain','Edit '+t.name)}
    ${!t.done&&!day&&!live()&&timer.state==='idle'?icon('choose:'+t.id,t===current()?'CircleDot':'ArrowUpRight',t===current()?'Current task':'Study next · '+t.name,t===current()?'active':''):''}</div>`
}
function planner(){
  const list=agenda(day),done=list.filter(t=>t.done),todoList=list.filter(t=>!t.done)
  const month=view==='Month', week=view==='Week'
  const move=week?7:1
  const when=month?date(day,{month:'long',year:'numeric'}):week?short(monday(day))+' – '+short(monday(day)+6):date(day,{weekday:'short',month:'long',day:'numeric'})
  const nav=`<div class="datebar">${icon('move:-'+move,'ChevronLeft','Previous')}<strong>${when}</strong>${icon('move:'+move,'ChevronRight','Next')}${day?b('day:0','Today'):''}</div>`
  const tools=`<div class="aux">${icon('notes','NotebookPen','Daily notes')}${icon('copy','Copy','Copy schedule')}${pick('view',['Agenda','Board','Day','Week','Month'],view,'Planner view')}</div>`
  let body=''
  if(month||week){
    const start=dayOf(iso(day).slice(0,8)+'01')
    const dates=Array.from({length:week?7:42},(_,i)=>monday(week?day:start)+i)
    body=`<div class="calendar ${week?'week':''}">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name=>'<small>'+name+'</small>').join('')}${dates.map(d=>{
      const items=agenda(d)
      return b('day:'+d,`<strong>${Number(iso(d).slice(-2))}</strong>`+(week?items.map(t=>'<small>'+t.time+'</small>'+taskName(t)).join(''):items.length?'<small>'+duration(items.reduce((sum,t)=>sum+t.min,0))+'</small>':''),d===day?'selected':!week&&iso(d).slice(0,7)!==iso(day).slice(0,7)?'muted':'',date(d))
    }).join('')}</div>`
  }else if(!list.length)body=blank('Nothing planned yet.',b('copy','Copy another day'+I.ArrowRight))
  else if(view==='Agenda')body=todoList.map(block).join('')+(done.length?`<details class="completed"><summary>Completed · ${done.length}</summary>${done.map(block).join('')}</details>`:'')
  else if(view==='Board'){
    const front=day?todoList[0]:current()
    body='<div class="board">'+[ [front].filter(Boolean),todoList.filter(t=>t!==front),done ].map((group,i)=>`<section><h3>${['Up next','To study','Completed'][i]}</h3>${group.map(block).join('')||'<small>—</small>'}</section>`).join('')+'</div>'
  }else body=`<div class="daygrid"><h3>Planned</h3><h3>Actual</h3><div>${list.map(block).join('')}</div><div>${day===0?records():'<small>No session details for this date.</small>'}</div></div>`
  return panel('Planner',line(nav,tools,'toolbar')+body,subjects.length?b('add',I.Plus+' Add task','primary'):b('subject','Add subject','primary'))
}
const monday=d=>d-((d+1)%7+7)%7
const records=()=>historyLog.map((t,i)=>b('record:'+i,stack(esc(t.name),esc(subjects[t.s]))+spent(t.seconds),'record')).join('')||'<small>No sessions yet.</small>'
const coverage=()=>topics.length?Math.round(topics.filter(t=>t.done).length/topics.length*100)+'%':'—'
const weekData=()=>[...(scenario==='First launch'||scenario==='Empty day'?[0,0,0,0,0,0]:[360,290,420,230,380,410]),Math.floor(todayTotal()/60)]
function progress(){
  let body=''
  if(tab==='Overview'){
    const values=weekData()
    if(!values.some(Boolean)&&!todayTotal()&&!topics.some(t=>t.done)&&!mocks.length)body=blank('Your first session starts here.',b('page:Today','Go to Today'+I.ArrowRight,'primary'))
    else{
      const metrics=[['Last 7 days',spent(values.slice(0,-1).reduce((a,c)=>a+c,0)*60+todayTotal())],['Syllabus covered',coverage()],['Latest mock',mocks.length?mocks[0][2]+' / 100':'—']]
      body=`<div class="metrics">${metrics.map(([key,val])=>'<div><small>'+key+'</small><strong>'+val+'</strong></div>').join('')}</div>
      ${line('<h2>Study time</h2>',b('analytics','Detailed analytics'+I.ArrowUpRight),'charthead')}
      <div class="bars" role="group" aria-label="Daily study time">${values.map((m,i)=>b('stats:'+i,`<small>${m?duration(m):'—'}</small><span style="height:${m/Math.max(480,...values)*0.76*100}%"></span><small>${i===6?'Today':date(i-6,{weekday:'short'})}</small>`,i===6?'todaybar':'',short(i-6)+' · '+duration(m))).join('')}</div>`
    }
  }else if(tab==='Syllabus'){
    const groups=subjects.map((subject,s)=>{
      const all=topics.filter(t=>t.s===s)
      const list=all.filter(t=>filter==='All topics'||(filter==='Unfinished'?!t.done:t.done&&!t.revised))
      if(!list.length)return ''
      return `<section class="syllabus">${b('expand:'+s,`<span>${esc(subject)}</span><small>${all.filter(t=>t.done).length} / ${all.length}</small>`+(openGroup===s?I.ChevronDown:I.ChevronRight),'group','','aria-expanded="'+(openGroup===s)+'"')}
      ${openGroup===s?list.map(t=>{
        const id=topics.indexOf(t)
        return `<div class="topic">${b('topic:'+id,t.done?I.Check:'','check '+(t.done?'checked':''),'Toggle '+t.name)}<span>${esc(t.name)}</span>
        ${t.done?b('revise:'+id,t.revised?'Revised today':'Log revision','subtle'):''}${icon('plan:'+id,'Plus','Plan '+t.name)}</div>`
      }).join(''):''}</section>`
    }).join('')
    body=line('<h2>'+(topics.length?coverage()+' covered':'Topics')+'</h2>','<div class="aux">'+pick('filter',['All topics','Unfinished','Revision due'],filter,'Topic filter')+b('newtopic',I.Plus+' Topic')+'</div>','toolbar')+(groups||blank('No topics here.',subjects.length?'':b('gate','Set up GATE CSE','primary')))
  }else body=line('<h2>Mock history</h2>',b('mock',I.Plus+' Record score','primary'),'toolbar')+(mocks.length?mocks.map(([name,d,score])=>line(stack(esc(name),date(d)),'<strong>'+score+' / 100</strong>','record')).join(''):blank('No scores recorded yet.'))
  return panel('Progress',tabs('tab',['Overview','Syllabus','Mock tests'],tab)+body,countdown()||b('exam',exam?esc(exam.name):'Add exam'))
}
const sections=['Appearance','Goals & timer','Subjects','Desktop','Distractions','Local data','Cloud']
const modes=['Stopwatch','Countdown','25 / 5','50 / 10']
const pref=(title,control)=>line('<span>'+title+'</span>',control,'pref')
const toggle=(cmd,label,on)=>`<input type="checkbox" data-change="${cmd}" aria-label="${label}" ${on?'checked':''}>`
const setting=name=>pref(name,toggle('pref:'+name,name,preferences[name]))
const arts=()=>`<div class="choices">${[...portraits,{name:'None'}].map(({name},i)=>b('art:'+ (i===5?-1:i),(i===5?I.X:portrait('idle',i))+'<span>'+name+'</span>',(i===5?-1:i)===companion?'selected':'',name,'aria-pressed="'+((i===5?-1:i)===companion)+'"')).join('')}</div>`
function settings(){
  let body=''
  if(section==='Appearance')body=pref('Color mode',pick('mode',['Design default','Light','Dark','OLED'],displayMode,'Color mode'))+pref('Text size',pick('size',['Default','Large'],large?'Large':'Default','Text size'))+pref('Show exam countdown',toggle('showExam','Show exam countdown',showExam))+'<h3>Companion</h3>'+(v!==2?'<small>Shown in Minimal Companion</small>':'')+arts()
  if(section==='Goals & timer')body=pref('Daily goal',pick('goal',[2,4,6,8,10,12].map(n=>n+' hours'),goal/60+' hours','Daily goal'))+pref('Timer · study / break',pick('timer',modes,mode,'Timer mode'))+setting('Sound at the end of a session')+setting('Session reminders')+details('Study day & recovery','Time zone, daily rollover, idle detection and interrupted sessions')
  if(section==='Subjects')body=b('subject',I.Plus+' Add subject','primary')+subjects.map((s,i)=>pref(esc(s),icon('subject:'+i,'PencilLine','Edit '+s))).join('')
  if(section==='Desktop')body=setting('Minimize to tray on close')+setting('Launch at Windows startup')+setting('Keep Mini Timer on top')+'<h3>Prototype shortcuts</h3>'+[['Search','Ctrl K'],['Start, pause or resume','R'],['Focus Mode','F'],['Mini Timer','M'],['Add task','N'],['Compare designs','G']].map(([a,c])=>pref(a,'<kbd>'+c+'</kbd>')).join('')
  if(section==='Distractions')body=details('App limits & allowed sites','Choose Windows apps and HTTPS sites for the current interval.')+details('Foreground monitoring','Log, warn or pause on a distraction.')+details('Focus Guard · Chrome & Edge','Pair a browser, manage blocked sites, YouTube lectures, clean layout and unlock limits.')+setting('Hide recommendations in Study Mode')
  if(section==='Cloud')body='<p>Offline · No account connected</p>'+details('Study groups','Sign in to join a group, chat or share live activity.')+details('Rankings & privacy','Share totals, subjects and presence with selected groups.')+details('Personal cloud backup','Upload or restore a snapshot manually.')
  if(section==='Local data')body=details('Backups & restore','Local SQLite and JSON snapshots, automatic backups and recovery.')+details('Import & export','CSV sessions, study reports and ICS calendars.')+details('Delete local records','Requires confirmation in the desktop app.')
  if(['Local data','Distractions','Cloud','Desktop'].includes(section))body+='<p class="hint">Preview only. No device, file or network changes.</p>'
  return panel('Settings','<div class="settings">'+tabs('section',sections,section)+'<section><h2>'+section+'</h2>'+body+'</section></div>')
}
const details=(title,text)=>`<details><summary>${title}</summary><p>${text}</p></details>`

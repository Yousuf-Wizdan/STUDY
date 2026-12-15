const concepts=[
  ['Drift','Waves','A quiet sunset workspace. The next task stays within reach.'],
  ['Folio','BookOpenText','A two-page study journal. See the whole day alongside the timer.'],
  ['Tempo','AudioLines','A studio console. Switch subjects with a single key.'],
  ['Mochi','Cat','An illustrated study companion with a checklist and a daily goal.'],
  ['Summit','MountainSnow','An alpine training log. Track time against each subject target.']
]
const subjects=['Algorithms','Operating Systems','Databases','Computer Networks']
const tasks=['Graph traversal','Virtual memory','SQL joins','Routing protocols']
const icons=['Network','Cpu','Database','Route']
const colors=['#fe703c','#a3bafc','#a4d085','#efbf68']
const schedule=['14:00','15:15','16:30','18:00']
const lengths=[60,50,60,45]
const targets=[180,120,90,90]
const previous=[82,70,50,40]
const elapsed=[23*60+18,0,0,0]
let current=0, running=false, anchor=0, expanded=false, details='', selected=0, overview=false
const done=[false,false,false,false]
const icon=name=>glyphs[name]??''
const pad=n=>String(n).padStart(2,'0')
function elapsedFor(i){
  return elapsed[i]+(i===current&&running?(performance.now()-anchor)/1000:0)
}
const seconds=()=>Math.floor(elapsedFor(current))
const timer=()=>[Math.floor(seconds()/3600),Math.floor(seconds()/60)%60,seconds()%60].map(pad).join(':')
const mins=i=>previous[i]+Math.floor(elapsedFor(i)/60)
const total=()=>subjects.reduce((sum,_,i)=>sum+mins(i),0)
const progress=()=>Math.min(100,Math.round(total()/480*100))
const duration=m=>m>=60?Math.floor(m/60)+'h '+pad(m%60)+'m':m+'m'
const elapsedText=()=>seconds()>=3600?timer():timer().slice(3)
const button=(action,contents,title,cls='')=>`<button data-action="${action}" class="${cls}" aria-label="${title}" title="${title}">${contents}</button>`
const act=(action,glyph,title,cls='')=>button(action,icon(glyph),title,cls)
const label=(action,glyph,title,cls='')=>button(action,icon(glyph)+'<span>'+title+'</span>',title,cls)
const focus=()=>act('focus',expanded?'Minimize2':'Maximize2',expanded?'Exit focus':'Focus mode','focus-btn')
const toggle=(word='Resume')=>label('pause',running?'Pause':'Play',running?'Pause':word,'go')
const skip=()=>act('next','SkipForward','Next subject','skip')
const badge=(i)=>`<span class="subject-art s${i}">${icon(icons[i])}</span>`
const completion=i=>button('check'+i,done[i]?icon('Check'):'',(done[i]?'Reopen ':'Complete ')+tasks[i],'checkbox '+(done[i]?'checked':''))
const activeLabel=()=>button('subjects',icon(icons[current])+subjects[current]+icon('ChevronDown'),'Change subject','topic')
const clock=(full=true)=>`<div class="clock" data-time="${full?'full':'short'}">${full?timer():elapsedText()}</div>`
const goal=()=>`<div class="bar"><i style="width:${progress()}%"></i></div>`
const brand=(name='BookOpen')=>`<div class="brand">${icon(name)}Studyline</div>`
const smallClock=()=>`<span class="elapsed">${duration(total())} <em>/ 8h</em></span>`
const date='Tuesday, December 15'
const next=()=>{for(let n=1;n<4;n++)if(!done[(current+n)%4])return(current+n)%4;return(current+1)%4}
function options(){
  return subjects.map((s,i)=>button('select'+i,badge(i)+'<span>'+s+'<small>'+tasks[i]+'</small></span><b>'+duration(mins(i))+'</b>'+icon(i===current?'Check':'Play'),'Study '+s,'option')).join('')
}
function detailPane(){
  if(!details)return ''
  const content={
    subjects:['Switch subject',options()],
    plan:['Today’s plan',tasks.map((t,i)=>`<div class="option">${completion(i)}<span class="${done[i]?'through':''}">${t}<small>${subjects[i]} · ${lengths[i]} min</small></span><b>${schedule[i]}</b>${act('select'+i,'Play','Study '+subjects[i])}</div>`).join('')],
    progress:['Study progress',`<div class="inspector-goal">${smallClock()}${goal()}</div>`+subjects.map((s,i)=>`<div class="option">${badge(i)}<span>${s}<small>${duration(mins(i))} of ${duration(targets[i])}</small></span><b>${Math.round(mins(i)/targets[i]*100)}%</b></div>`).join('')]
  }[details]
  return `<div class="veil" data-action="close"><aside class="inspect" role="dialog" aria-label="${content[0]}" aria-modal="true"><div class="line"><h2>${content[0]}</h2>${act('close','X','Close panel')}</div>${content[1]}</aside></div>`
}
function focusScreen(id){
  return `<section class="quiet">${id===0?art.dusk:id===4?'<img class="photo" src="'+art.peak+'" alt="">':''}<div class="quiet-body">${activeLabel()}${clock()}<p>${tasks[current]}</p><div class="controls">${toggle()}${focus()}</div></div></section>`
}
function drift(){
  const i=next()
  return `${art.dusk}
  <header class="line drift-nav">${brand('Waves')}<div class="controls">${label('plan','ListChecks','Plan')}${label('progress','ChartNoAxesColumn','Progress')}${focus()}</div></header>
  <div class="drift-time">${activeLabel()}${clock(false)}<p>${tasks[current]}<span>·</span>${running?'Studying':'Paused'}</p><div class="controls">${toggle()}${skip()}</div></div>
  <section class="drift-base"><div class="line"><div class="lake-goal"><div class="line"><span>Today</span>${smallClock()}</div>${goal()}</div>
  ${button('select'+i,`<span class="next-copy"><small>Up next · ${schedule[i]}</small><strong>${tasks[i]}</strong></span>`+icon('CirclePlay'),'Study '+subjects[i],'up-next')}</div>
  <div class="dock">${subjects.map((s,j)=>button('select'+j,icon(icons[j])+'<span>'+s+'</span><b>'+duration(mins(j))+'</b>','Study '+s,current===j?'active':'')).join('')}</div></section>`
}
function folio(){
 return `<header class="folio-top line">${brand('BookOpenText')}<div class="controls">${label('subjects','Layers3','Subjects')}${label('progress','ChartNoAxesCombined','Review')}${focus()}</div></header>
 <div class="spread"><section class="sheet-left"><div class="folio-day">Tuesday <i>15</i></div><div class="month">DECEMBER &nbsp; 2026</div>${art.fruit}
 <div class="folio-current"><span class="overline">Current session</span><h1>${tasks[current]}</h1>${activeLabel()}${clock(false)}<div class="controls">${toggle('Continue')}${skip()}</div></div>
 <div class="folio-goal line"><span>Today’s study</span>${smallClock()}</div>${goal()}</section>
 <section class="sheet-right"><div class="line"><h2>Daily plan</h2><span class="folio-count">${done.filter(Boolean).length} of 4 complete</span></div>
 <div class="week">${'MTWTFSS'.split('').map((d,i)=>`<span class="${i===1?'chosen':''}">${d}<b>${14+i}</b></span>`).join('')}</div>
 <div class="journal">${tasks.map((task,i)=>`<div class="journal-item ${current===i?'now':''}"><time>${schedule[i]}</time>${completion(i)}${button('select'+i,`<div class="${done[i]?'through':''}">${task}<small>${subjects[i]} · ${lengths[i]} min</small></div>`+icon(i===current?'Bookmark':'ChevronRight'),'Study '+subjects[i])}</div>`).join('')}</div>
 <div class="footnote">${icon('Flag')}<span>GATE CSE</span><i></i><span>53 days to go</span></div></section></div>`
}
function dial(){
 const marks=Array.from({length:60},(_,i)=>`<path d="M130 8v${i%5===0?16:8}" transform="rotate(${i*6} 130 130)" stroke="${i<seconds()/36?'#ff6938':'#666765'}" stroke-width="${i%5===0?3:1.5}"/>`).join('')
 return `<svg class="dial" viewBox="0 0 260 260">${marks}<circle cx="130" cy="130" r="97" fill="#191b1c" stroke="#525353" stroke-width="2"/><circle cx="130" cy="130" r="90" fill="#242626" stroke="#111" stroke-width="4"/><path d="M130 42v16" stroke="#ff6737" stroke-width="5" transform="rotate(${seconds()/10} 130 130)"/></svg>`
}
function tempo(){
 const beats=Array.from({length:120},(_,i)=>`<i style="height:${i%10===0?100:i%5===0?70:32}%;background:${i/120<total()/480?'#ff6938':'#434646'}"></i>`).join('')
 return `<header class="line tempo-header">${brand('AudioLines')}<div class="controls">${label('plan','ListChecks','Queue')}${label('progress','Activity','Stats')}${focus()}</div></header>
 <div class="machine"><section class="display"><div class="line"><span class="overline"><i class="lamp"></i>${running?'Recording':'Paused'}</span><span class="mono">CH 0${current+1} &nbsp;/&nbsp; ${subjects[current].toUpperCase()}</span></div>
 ${clock()}<div class="console-task">${icon('ArrowRight')} ${tasks[current]}</div>
 <div class="meter">${beats}</div><div class="line mono"><span>DAILY TARGET</span>${smallClock()}</div></section>
 <section class="transport"><div class="knob">${dial()}${act('pause',running?'Pause':'Play',running?'Pause':'Resume','go')}</div>
 <div class="line transport-label"><span>${running?'PAUSE':'RESUME'}</span>${skip()}</div></section></div>
 <div class="deck-head line"><span class="overline">Subject keys</span><small>F1 – F4</small></div>
 <div class="keys">${subjects.map((s,i)=>button('select'+i,`<div class="line"><span class="key-code">F${i+1}</span>${icon(icons[i])}</div><strong>${s}</strong><div class="line"><span>${duration(mins(i))}</span><i class="led" style="--key:${colors[i]}"></i></div>`,'Study '+s,current===i?'active':'')).join('')}</div>`
}
function mochi(){
 return `<header class="line mochi-header">${brand('Cat')}<div class="controls">${label('progress','Flame','12 day streak')}${focus()}</div></header>
 <div class="mochi-main"><div class="terrarium">${art.meadow}<div class="mochi-time">${activeLabel()}${clock(false)}<p>${tasks[current]}</p><div class="controls">${toggle('Let’s study')}${skip()}</div></div>${art.cat}</div>
 <div class="mochi-right"><div class="line"><h2>My day</h2><span class="day-tag">Tue, Dec 15</span></div>
 <div class="mochi-summary"><div class="line"><b>${icon('Target')} Daily goal</b>${smallClock()}</div><div class="stickers">${Array.from({length:8},(_,i)=>`<span class="${i<Math.floor(total()/60)?'got':''}">${icon(i<Math.floor(total()/60)?'Sparkle':'Circle')}</span>`).join('')}</div></div>
 <div class="line task-head"><h3>Study list</h3><span>${done.filter(Boolean).length} / 4</span></div>
 <div class="mochi-tasks">${tasks.map((task,i)=>`<div class="mochi-task ${current===i?'active':''}">${completion(i)}${button('select'+i,`<span class="${done[i]?'through':''}">${task}<small>${subjects[i]}</small></span>`+icon(i===current?'Headphones':'Play'),'Study '+subjects[i])}</div>`).join('')}</div></div></div>`
}
function summit(){
 return `<div class="summit-main"><section class="summit-photo"><img src="${art.peak}" class="photo" alt="Snowy mountain ridge above the clouds">
 <div class="line">${brand('MountainSnow')}${focus()}</div>
 <div class="summit-info"><span class="overline">${running?'In session':'Session paused'}</span>${clock()}<div class="summit-subject">${activeLabel()}<span>/</span>${tasks[current]}</div><div class="controls">${toggle()}${skip()}</div></div></section>
 <section class="summit-sheet"><div class="line summit-date"><span>Tuesday, 15 Dec</span>${act('plan','CalendarDays','Open plan')}</div>
 <section class="summit-goal"><div class="line"><h2>Daily target</h2>${act('progress','ArrowUpRight','View progress')}</div><div class="big-total">${smallClock()}</div>
 <div class="pillars">${Array.from({length:48},(_,i)=>`<i class="${i<total()/10?'hit':''}"></i>`).join('')}</div><div class="line axis"><span>0h</span><span>4h</span><span>8h</span></div></section>
 <div class="line summit-queue"><h2>Subjects</h2><span>Studied / goal</span></div>
 ${subjects.map((s,i)=>button('select'+i,`<div class="line"><span>${icon(icons[i])} ${s}</span><span>${duration(mins(i))} <em>/ ${duration(targets[i])}</em></span></div><div class="bar"><i style="width:${Math.min(mins(i)/targets[i]*100,100)}%"></i></div>`,'Study '+s,'track '+(current===i?'active':''))).join('')}</section></div>`
}
const views=[drift,folio,tempo,mochi,summit]
const gallery=document.getElementById('gallery')
const choices=document.getElementById('choices')
const summary=document.getElementById('summary')
function resize(){
 const scale=Math.min(1,gallery.clientWidth/1200)
 gallery.style.setProperty('--scale',scale)
 gallery.style.setProperty('--screen-height',720*scale+'px')
}
function draw(){
  const chosen=concepts[selected]
  choices.innerHTML=concepts.map(([name,glyph],i)=>`<button data-action="design${i}" aria-pressed="${selected===i&&!overview}">${icon(glyph)}<span>${name}</span></button>`).join('')+button('all',icon('Grid2X2'),'Compare all five','compare '+(overview?'on':''))
  summary.innerHTML=overview?'<strong>All five</strong><span>Select a name to open that design.</span>':'<strong>'+chosen[0]+'</strong><span>'+chosen[2]+'</span>'
  gallery.innerHTML=(overview?[0,1,2,3,4]:[selected]).map(id=>`${overview?button('design'+id,concepts[id][0]+icon('ArrowUpRight'),'Open '+concepts[id][0],'compare-link'):''}<div class="frame"><article aria-label="${concepts[id][0]} design" class="screen ${concepts[id][0].toLowerCase()}">${expanded?focusScreen(id):views[id]()}${details&&selected===id?detailPane():''}</article></div>`).join('')
  resize()
}
function pause(){
  if(running)elapsed[current]=elapsedFor(current)
  else anchor=performance.now()
  running=!running
}
function change(i){
  if(i!==current){
    if(running)elapsed[current]=elapsedFor(current)
    current=i
    running=true
    anchor=performance.now()
  }else if(!running)pause()
}
function handle(action,screen){
 if(action.startsWith('design')){selected=+action.slice(-1);expanded=false;details='';overview=false}
 else if(action==='all'){overview=!overview;expanded=false;details=''}
 else{
   if(screen)selected=concepts.findIndex(([name])=>screen.classList.contains(name.toLowerCase()))
   if(action==='pause')pause()
   if(action==='focus'){expanded=!expanded;overview=false}
   if(action==='next')change(next())
   if(action.startsWith('select')){change(+action.slice(-1));details=''}
   if(action.startsWith('check')){const i=+action.slice(-1);done[i]=!done[i]}
   if(action==='close')details=''
   if(['subjects','plan','progress'].includes(action))details=action
 }
 draw()
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-action]')
 if(!target||target.classList.contains('veil')&&e.target!==target)return
 const wasFocused=document.activeElement===target
 const screen=target.closest('.screen')
 const frame=screen?.parentElement
 const screenIndex=[...gallery.querySelectorAll('.frame')].indexOf(frame)
 handle(target.dataset.action,screen)
 if(details)gallery.querySelector('.inspect button')?.focus({preventScroll:true})
 else if(wasFocused){
  const root=screen?gallery.querySelectorAll('.screen')[Math.max(0,screenIndex)]:choices
  root?.querySelector('[data-action="'+target.dataset.action+'"]')?.focus({preventScroll:true})
 }
 if(target.classList.contains('compare-link'))choices.scrollIntoView({block:'nearest'})
})
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(details&&e.key==='Tab'){
   const buttons=[...gallery.querySelectorAll('.inspect button')]
   const i=buttons.indexOf(document.activeElement)
   e.preventDefault()
   buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus()
   return
 }
 if(e.key==='Escape'){if(details)handle('close');else if(expanded)handle('focus')}
 if(/^[1-5]$/.test(e.key))handle('design'+(Number(e.key)-1))
 if(selected===2&&/^F[1-4]$/.test(e.key)){e.preventDefault();handle('select'+(Number(e.key.slice(1))-1))}
})
let lastMinute=0
setInterval(()=>{
  if(!running)return
  gallery.querySelectorAll('[data-time]').forEach(node=>{const time=node.dataset.time==='full'?timer():elapsedText();if(node.textContent!==time)node.textContent=time})
  const minute=Math.floor(seconds()/60)
  if(lastMinute!==minute){lastMinute=minute;draw()}
},300)
new ResizeObserver(resize).observe(gallery)
draw()

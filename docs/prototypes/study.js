// Five isolated desktop prototypes, one in-memory study day. No Studyline APIs.
const names=['Transit','Letterpress','Observatory','Patch','Glasshouse']
const details=[
 ['Follow the day in order. The route connects planned stops to a running session.','Best all-round fit. A long unscheduled backlog needs another list.','Calendar uses route lanes. Analytics compares planned and actual journeys. Syllabus maps prerequisites. Mini keeps the next stop and clock.'],
 ['Scan the day like a printed timetable. Pick a weekday to open its agenda.','Best for planning. The large date takes space away from live status.','Calendar expands the week into a month. Analytics uses ruled tables. Syllabus becomes a contents page. Mini keeps the red time rule.'],
 ['Set a focus interval and read its progress around the clock.','Best for long sessions. The dial leaves less room for rescheduling.','Calendar keeps the dark agenda. Analytics pairs orbit totals with tables. Syllabus groups related topics. Mini shows digits and a thin arc.'],
 ['Check off tasks with Peter Parker. Every half hour fills another star.','Closest to the current release. Bold shapes limit information density.','Calendar uses tabbed weeks. Analytics pairs stars with exact totals. Syllabus becomes a checklist. Mini keeps the study companion visible.'],
 ['Pick a subject to see its next task and time logged.','Best for balancing courses. Time order is less obvious across subjects.','Calendar filters by subject. Analytics compares subject totals. Syllabus branches into topic lists. Mini shows the subject icon and time.']
]
const pages=['Today','Study timer','Planner'], logos=['TrainFront','LibraryBig','Orbit','BookOpen','Sprout']
const subjects=['Algorithms','Databases','Operating systems','Discrete math'], icons=['Network','Database','Cpu','Binary']
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const tasks=['SQL joins','Graph traversal','Virtual memory','Counting principles'].map((name,id)=>({id,name,subject:[1,0,2,3][id],day:3,start:[540,630,720,840][id],minutes:[60,50,40,30][id],done:id===0}))
;['Binary trees','Transactions','Scheduling','','Graph coloring','Mock exam','Weekly review'].forEach((name,d)=>{
 if(name)tasks.push({name,id:tasks.length,subject:d%4,day:d,start:540+60*(d%4),minutes:50,done:d<3})
})
const records=[{name:'SQL joins',subject:1,seconds:3600,id:0},{name:'Sorting review',subject:0,seconds:1800}]
let filter=-1
const params=new URLSearchParams(location.search)
let v=Math.max(0,names.indexOf(params.get('variant'))),p=Math.max(0,pages.indexOf(params.get('view'))),day=3,chosen=1,mode=0,preset=25,elapsed=0,since=0,quiet=false,mini=false,notice='',notes={},editId
let color=0
if(palettes){color=Math.max(0,palettes.indexOf(params.get('color')));v=3}
const root=document.querySelector('#app'),dialog=document.querySelector('dialog'),bar=document.querySelector('#bar')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const B=(act,html,css='',label='')=>`<button type="button" data-act="${act}" class="${css}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${html}</button>`
const pad=n=>String(n).padStart(2,'0'), hm=m=>pad(Math.floor(m/60))+':'+pad(m%60)
function duration(m){return m>=60?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):m+'m'}
const current=()=>tasks[chosen],list=d=>tasks.filter(t=>t.day===d).sort((a,b)=>a.start-b.start),total=()=>Math.floor(records.reduce((s,r)=>s+r.seconds,0)/60)
const time=()=>elapsed+(since?Math.floor((Date.now()-since)/1000):0)
const clock=()=>{let n=mode===2?time():Math.max(0,preset*60-time());return (n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)}
const begin=()=>B('toggle',(since?I.Pause:I.Play)+(since?'Pause':elapsed?'Resume':'Start'+(p===0?' studying':'')),'primary')
const timer=()=>'<span class="digits">'+clock()+'</span>'
const subject=t=>`<span class="subject s${t.subject}">${I[icons[t.subject]]} ${subjects[t.subject]}</span>`
const add=()=>B('add',I.Plus+' Add block','add')
function row(t){
 return `<div class="task s${t.subject} ${t.done?'done':''} ${chosen===t.id?'chosen':''}">
 <time>${hm(t.start)}</time>${B('check'+t.id,t.done?I.Check:'','box',(t.done?'Reopen ':'Complete ')+t.name)}
 ${B('edit'+t.id,'<strong>'+esc(t.name)+'</strong><small>'+subjects[t.subject]+' · '+duration(t.minutes)+'</small>','title','Edit '+t.name)}
 ${B((t.done?'edit':'go')+t.id,t.done?I.PencilLine:chosen===t.id&&since?I.Pause:I.Play,'go',t.done?'Review '+t.name:chosen===t.id&&since?'Pause':'Start '+t.name)}</div>`
}
function agenda(d=3,title='Study plan'){
 return `<section class="agenda"><div class="split"><h2>${title}</h2>${add()}</div>${list(d).map(row).join('')||'<p>No blocks planned. Add one for '+days[d]+'.</p>'}</section>`
}
function goal(){
 return `<section class="goal"><div class="split"><h2>Daily goal</h2><b>${Math.round(total()/180*100)}%</b></div>
 <div class="total">${duration(total())} <small>of 3h</small></div>
 ${v===3?'<div class="stars">'+times(6,i=>'<i class="'+(i*30<total()?'earned':'')+'">'+I.Star+'</i>')+'</div>':'<progress aria-label="Daily study goal" max="180" value="'+total()+'"></progress>'}
 <small>${total()>=180?'Goal reached':duration(180-total())+' left today'} · ${list(3).filter(t=>t.done).length} of ${list(3).length} tasks done</small></section>`
}
function historyList(){
 return `<section class="history"><h2>Today’s intervals</h2>${records.slice().reverse().map(r=>`<div class="split"><div>${esc(r.name)}<small>${subjects[r.subject]}</small></div><b>${r.seconds<60?r.seconds+'s':duration(Math.floor(r.seconds/60))}</b></div>`).join('')}</section>`
}
function courses(){
 return '<section class="courses"><h2>Subjects</h2>'+subjects.map((s,i)=>B('course'+i,I[icons[i]]+'<span>'+s+'</span><b>'+duration(Math.floor(records.filter(r=>r.subject===i).reduce((a,b)=>a+b.seconds,0)/60))+'</b>','s'+i+(current().subject===i?' picked':''))).join('')+'</section>'
}
const focusButton=()=>B('focus',I.Maximize2,'go','Focus mode')
function route(){
 return '<div class="route" aria-hidden="true">'+times(7,i=>'<i class="'+(i===0?'filled':'')+'"></i>').replace('<i class="filled"></i>','<i class="filled">'+I.TrainFront+'</i>')+'</div>'
}
function headline(){return `<div class="split heading"><h1>${pages[p]}</h1><span>Thursday, 17 December</span></div>`}
function session(){
 return `<div class="session">${subject(current())}<h2>${esc(current().name)}</h2><div class="actions">${begin()}${B('page1',timer()+I.ArrowUpRight,'timeLink','Open study timer')}</div></div>`
}
function today(){
 switch(v){
 case 0:return headline()+`<section class="railhero">${train()}<div><div class="kicker">${since?'In session':'Next stop'} &nbsp; / &nbsp; ${hm(current().start)}</div>${session()}</div></section>
 <div class="cols">${agenda(3,'Today’s route')}<aside>${goal()}${B('page2',I.CalendarDays+' Open planner '+I.ArrowRight,'link')}</aside></div>`
 case 1:return `<div class="pressHead"><h1>Thursday<span>.</span></h1><div>December 17, 2026<br>Week 51 &nbsp; / &nbsp; Today</div>${library()}</div>
 <div class="spread"><aside><div class="kicker">On the desk</div>${session()}${goal()}</aside>${agenda(3,'The daily agenda')}</div>`
 case 2:return `<div class="skygrid"><section class="sky"><div class="kicker">Thursday &nbsp; / &nbsp; 17 December</div>${dial()}<h1>${esc(current().name)}</h1>${subject(current())}<div class="actions">${begin()}${focusButton()}</div></section><aside>${goal()}${agenda(3,'Session queue')}</aside></div>`
 case 3:return `<div class="split heading"><h1>My day</h1><b>Thursday, Dec 17</b></div><div class="patchgrid"><div><section class="patchhero"><div class="kicker">Study with Peter Parker</div>${spider}${session()}</section></div><aside>${goal()}${agenda(3,'My checklist')}</aside></div>`
 case 4:return `<div class="gardenGrid"><section class="plant"><div class="kicker">Thursday, 17 December</div><h1>Today</h1>${garden()}${goal()}</section><div class="shelf">${courses()}<section class="selected"><div class="split"><h2>Selected task</h2>${B('page2','Planner '+I.ArrowUpRight)}</div>${session()}</section></div></div>`
 }
}
function dial(){return `<div class="dial">${orbit()}<div>${timer()}<small>${['Pomodoro','Countdown','Stopwatch'][mode]}</small></div></div>`}
function modes(){
 return `<div class="modes">${['Pomodoro','Countdown','Stopwatch'].map((s,i)=>B('mode'+i,s,mode===i?'on':'')).join('')}</div>
 ${mode===2?'':`<div class="presets">${[25,50,90].map((m,i)=>B('preset'+m,m+(mode===0?' / '+[5,10,15][i]:' min'),preset===m?'on':'')).join('')}</div>`}`
}
function controls(){
 return `<div class="actions">${begin()}${B('finish',I.Square+' Finish','finish')}${focusButton()}</div>`
}
function study(){
 const t=current()
 const face=`<section class="face">${modes()}<div class="center">
 ${v===3?spider:''}${v===4?garden():''}${subject(t)}<h1>${esc(t.name)}</h1>
 ${v===2?dial():timer()}${v===0?route():v===1?'<progress class="rule" aria-label="Session progress" max="100"></progress>':''}
 ${controls()}</div><div class="tools">${B('notes',I.NotebookPen+' Session notes')}${B('mini',I.PanelTop+' Mini timer')}</div></section>`
 return `<div class="study">${face}<aside>${v===1?historyList()+courses():courses()+historyList()}</aside></div>`
}
function week(){
 return '<div class="week">'+days.map((d,i)=>B('day'+i,'<span>'+d+'</span> <b>'+(14+i)+'</b>'+(v===1||v===4?'<small>'+list(i).length+(list(i).length===1?' block':' blocks')+'</small>':''),i===day?'on':'')).join('')+'</div>'
}
function planner(){
 const plans=list(day).filter(t=>v!==4||filter<0||t.subject===filter)
 const left=`<section class="plan"><div class="split"><h2>${days[day]}, Dec ${day+14}</h2>${B('journal',I.NotebookPen+' Daily notes')}</div>
 ${plans.map(t=>`<div class="entry s${t.subject}">${row(t)}<div class="compare"><span>Planned · ${duration(t.minutes)}</span><span>Actual · ${duration(Math.floor(records.filter(r=>r.id===t.id).reduce((s,r)=>s+r.seconds,0)/60))}</span></div></div>`).join('')||'<p>This day is open.</p>'+add()}</section>`
 const strip=`<div class="running">${B('page1',I.Timer+esc(current().name)+' '+timer())}${begin()}</div>`
 const top=`<div class="split heading"><h1>${['Route planner','The week','Planner','My planner','Weekly planner'][v]}</h1>${add()}</div>`
 const right=`<aside>${v===4?'<section class="courses"><h2>Filter by subject</h2>'+['All subjects',...subjects].map((s,i)=>B('filter'+i,(i?I[icons[i-1]]:I.ListChecks)+s,filter===i-1?'picked':'')).join('')+'</section>':v===3?'<div class="sticker">'+spider+'</div>':v===2?dial():v===1?library():train()}${strip}</aside>`
 const note=B('journal',I.NotebookPen+' Daily notes')
 const footer='<div class="bottom">'+note+strip+'</div>'
 if(v===0){
 const line=t=>{
 const actual=Math.floor(records.filter(r=>r.id===t.id).reduce((s,r)=>s+r.seconds,0)/60)
 const scale=Math.max(60,...plans.map(item=>item.minutes),...records.map(r=>Math.ceil(r.seconds/60)))
 return `<div class="track s${t.subject}">${row(t)}<div class="bars">${[t.minutes,actual].map((m,i)=>`<div><span>${i?'Actual':'Planned'}</span><i style="width:${m/scale*55}%"></i><b>${duration(m)}</b></div>`).join('')}</div></div>`
 }
 return top+week()+'<div class="tracks">'+plans.map(line).join('')+(plans.length?'':'<p>No blocks on this route yet.</p>')+'</div>'+footer
 }
 if(v===1)return top+'<div class="columns">'+days.map((d,i)=>`<section class="${day===i?'marked':''}">${B('day'+i,d+' <b>'+(14+i)+'</b>',i===day?'on':'')}${list(i).map(t=>B('edit'+t.id,hm(t.start)+'<strong>'+esc(t.name)+'</strong>','brief')).join('')}</section>`).join('')+'</div><div class="pressPlan">'+left+strip+'</div>'
 if(v===3){
 const piles=[plans.filter(t=>!t.done&&t.id!==chosen),plans.filter(t=>!t.done&&t.id===chosen),plans.filter(t=>t.done)]
 return top+week()+'<div class="board">'+piles.map((pile,j)=>`<section><h2>${['To study','Up next','Done'][j]} · ${pile.length}</h2>${pile.map(t=>`<article>${subject(t)}${B('edit'+t.id,esc(t.name)+'<small>'+hm(t.start)+' · '+duration(t.minutes)+'</small>','title')}${B(j===0?'queue'+t.id:'check'+t.id,[I.ArrowRight+' Up next',I.Check+' Done',I.RotateCcw+' Reopen'][j],'move')}${j===1?B('go'+t.id,since?I.Pause:I.Play,'go',since?'Pause':'Start '+t.name):''}</article>`).join('')||'<small>Nothing here yet</small>'}</section>`).join('')+'</div>'+footer
 }
 return top+`<div class="planning">${week()}<div class="planbody">${left}${right}</div></div>`
}
function nav(){
 return `<header><div class="brand">${I[logos[v]]} Studyline</div><nav aria-label="Studyline">${pages.map((label,i)=>B('page'+i,I[['LayoutDashboard','Timer','CalendarDays'][i]]+label,p===i?'on':'')).join('')}</nav>
 ${B('more',I.Menu+' More','more')}${B('search',I.Search+'<kbd>Ctrl K</kbd>','search','Search tasks and views')}</header>`
}
function draw(focus){
 const old=focus||document.activeElement?.dataset.act
 root.className='v'+v+(quiet?' quiet':'')
 if(palettes)document.body.dataset.color=palettes[color]
 root.innerHTML=quiet?`<main>${subject(current())}<h1>${esc(current().name)}</h1>${timer()}<div class="actions">${begin()}${B('focus',I.Minimize2+' Exit focus')}</div></main>`:nav()+'<main>'+[today,study,planner][p]()+'</main>'+(mini?'<div class="mini">'+B('page1',esc(current().name)+' '+timer())+begin()+B('mini',I.X,'','Close mini timer')+'</div>':'')
 bar.hidden=quiet
 bar.innerHTML=palettes?palettes.map((n,i)=>B('variant'+i,'<i data-color="'+n+'"></i>'+(i+1)+' <span>'+n+'</span>',color===i?'on':'',n)).join(''):
 B('prev',I.ChevronLeft,'','Previous design')+names.map((n,i)=>B('variant'+i,(i+1)+' <span>'+n+'</span>',v===i?'on':'')).join('')+B('next',I.ChevronRight,'','Next design')+B('compare','Compare','compare')
 document.querySelectorAll('button.on').forEach(el=>el.setAttribute('aria-pressed','true'))
 try{history.replaceState(null,'',(palettes?'?color='+palettes[color]:'?variant='+names[v])+'&view='+encodeURIComponent(pages[p]))}catch{}
 tick()
 document.querySelector('[data-act="'+old+'"]')?.focus({preventScroll:true})
}
function say(s){document.querySelector('[role=status]').textContent=s}
function tick(){
 if(mode!==2&&time()>=preset*60&&since){finish();return}
 document.querySelectorAll('.digits').forEach(n=>n.textContent=clock())
 const pct=100*(mode===2?time()%3600/3600:time()/(preset*60))
 document.querySelectorAll('.arc').forEach(n=>n.setAttribute('stroke-dasharray',((p===0&&!since&&!elapsed)?Math.min(100,total()/1.8):pct)+' 100'))
 document.querySelectorAll('.rule').forEach(n=>n.value=pct)
 document.querySelectorAll('.route i').forEach((n,i)=>{n.innerHTML=i===Math.floor(pct*.06)?I.TrainFront:'';n.classList.toggle('filled',i<=pct*.06)})
}
function finish(){
 let seconds=time()
 if(seconds)records.push({id:chosen,name:current().name,subject:current().subject,seconds})
 since=elapsed=0;quiet=false;draw();say('Timer stopped')
}

function modal(title,content){
 dialog.setAttribute('aria-label',title)
 dialog.innerHTML='<div class="split"><h2>'+title+'</h2>'+B('close',I.X,'','Close')+'</div>'+content
 if(!dialog.open)dialog.showModal()
 dialog.querySelector('input,textarea')?.focus()
}
function edit(id){
 editId=id
 const t=tasks[id]||{name:'',day:p===2?day:3,start:930,subject:0,minutes:30}
 modal(tasks[id]?'Edit block':'Add block',`<form id="block"><label>Task<input name="task" value="${esc(t.name)}" required pattern=".*\\S.*" maxlength="55"></label>
 <label>Subject<select name="subject">${subjects.map((s,i)=>'<option value="'+i+'" '+(i===t.subject?'selected':'')+'>'+s+'</option>').join('')}</select></label>
 <label>Day<select name="day">${days.map((s,i)=>'<option value="'+i+'" '+(i===t.day?'selected':'')+'>'+s+' '+(14+i)+'</option>').join('')}</select></label>
 <label>Start time<select name="start">${times(144,i=>'<option value="'+i*10+'" '+(i*10===t.start?'selected':'')+'>'+hm(i*10)+'</option>')}</select></label>
 <label>Minutes<input name="minutes" type="number" min="10" step="10" max="240" value="${t.minutes}" required></label><button class="primary">Save block</button></form>`)
}
function search(){
 modal('Find a task or view','<input type="search" aria-label="Search" placeholder="Type a task or view"><div id="results"></div>')
 const input=dialog.querySelector('input')
 input.oninput=()=>{document.querySelector('#results').innerHTML=[...pages.map((name,i)=>['page'+i,name]),...tasks.map(t=>['edit'+t.id,t.name])].filter(([,n])=>n.toLowerCase().includes(input.value.toLowerCase())).map(([a,n])=>B(a,esc(n)+I.ArrowRight)).join('')||'<p>No matches</p>'}
 input.oninput()
}
dialog.onsubmit=e=>{
 e.preventDefault()
 const f=new FormData(e.target)
 if(e.target.id==='block'){
 const t={id:editId,name:f.get('task').trim(),day:+f.get('day'),subject:+f.get('subject'),start:+f.get('start'),minutes:+f.get('minutes'),done:tasks[editId]?.done||false}
 tasks[editId]=t;day=t.day;filter=-1
 }else notes[e.target.id]=f.get('note')
 dialog.close();draw()
}
function act(a){
 if(dialog.open)dialog.close()
 const i=Number(a.match(/\d+$/)?.[0])
 if(a==='close')return
 if(a==='compare')return modal('Compare directions',`<p>Sample week, stored in memory. Switch with 1–5 or ← and →. Use T, S and P for views, R to start or pause and Esc to leave focus. Reload to reset.</p>${names.map((n,j)=>`<article>${B('variant'+j,(j+1)+' · '+n+I.ArrowRight)}<p>${details[j][0]} ${details[j][1]}</p><small>${details[j][2]}</small></article>`).join('')}`)
 if(a==='more')return modal('Beyond these three views','<p>'+details[v][2]+'</p><p>Settings, group study, leaderboards and the remaining tools stay in the full app.</p>'+B('focus',I.Focus+' Open focus mode'))
 if(a==='search')return search()
 if(a==='notes'||a==='journal'){
 const key=a+(a==='notes'?chosen:day)
 return modal(a==='notes'?'Session notes':'Daily notes',`<form id="${key}"><textarea name="note" aria-label="Notes" rows="6">${esc(notes[key]||'')}</textarea><button class="primary">Save notes</button></form>`)
 }
 if(a==='add'||a.startsWith('edit'))return edit(a==='add'?tasks.length:i)
 if(a==='prev'||a==='next'||a.startsWith('variant')){
 const index=palettes?color:v
 const next=a==='prev'?(index+4)%5:a==='next'?(index+1)%5:i
 if(palettes){color=next;say(palettes[color]);a='variant'+color}else v=next
 }
 if(a.startsWith('page')){p=i;quiet=false;mini=false}
 if(a.startsWith('day'))day=i
 if(a.startsWith('filter'))filter=i-1
 if(a.startsWith('queue')){if(chosen!==i&&(since||elapsed))finish();chosen=i;tasks[i].done=false}
 if(a.startsWith('check')){
 tasks[i].done=!tasks[i].done
 if(tasks[i].done&&chosen===i){
 if(since||elapsed)finish()
 chosen=list(tasks[i].day).find(t=>!t.done)?.id??chosen
 }
 say(tasks[i].done?'Task complete':'Task reopened')
 }
 if(a==='focus'){quiet=!quiet;mini=false}
 if(a==='mini'){mini=!mini;if(mini)p=2}
 if(a.startsWith('mode')||a.startsWith('preset')){
 if((a.startsWith('mode')?mode:preset)===i)return
 if(time()||since)finish()
 if(a.startsWith('mode'))mode=i;else preset=i
 }
 if(a.startsWith('course')||a.startsWith('go')){
 const id=a.startsWith('go')?i:(list(3).find(t=>t.subject===i&&!t.done)||tasks.find(t=>t.subject===i))?.id
 if(id===undefined)return modal('No study block','<p>Add a task for this subject first.</p>'+add())
 if(id!==chosen){if(since||elapsed)finish();chosen=id}
 if(a.startsWith('go')){if(!since)p=1;a='toggle'}
 }
 if(a==='toggle'){
 if(since){elapsed=time();since=0;say('Paused')}
 else{since=Date.now();say('Timer running')}
 }
 if(a==='finish')return finish()
 draw(a)
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]')?.dataset.act;if(a)act(a)})
document.addEventListener('keydown',e=>{
 if(dialog.open){if(e.key==='Enter'&&e.target.type==='search')dialog.querySelector('#results button')?.click();return}
 if(e.altKey||e.metaKey||e.shiftKey)return
 const k=e.key.toLowerCase()
 const a=e.ctrlKey?(k==='k'?'search':null):quiet?(k==='escape'?'focus':k==='r'?'toggle':null):({'1':'variant0','2':'variant1','3':'variant2','4':'variant3','5':'variant4',arrowleft:'prev',arrowright:'next',t:'page0',s:'page1',p:'page2',r:'toggle',f:'focus'})[k]
 if(a){e.preventDefault();act(a)}
 else if(k===' '&&e.target===document.body){e.preventDefault();act('toggle')}
})
draw()
setInterval(tick,250)

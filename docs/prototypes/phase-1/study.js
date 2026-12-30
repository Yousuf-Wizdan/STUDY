// A fixed Tuesday keeps the comparison reproducible, even offline.
const root=document.querySelector('#app'), modal=document.querySelector('dialog'), notice=document.querySelector('#notice')
const titles=['Ultra Minimal','Minimal Noir','Minimal Companion'], designs=['ultra','noir','companion']
const explanations=[
  'One quiet column. Pick a line from the queue or press Enter to start. The task gives way to the clock.',
  'A dark workspace with a separate timeline. Move between blocks with the arrow keys, then hide the queue while studying.',
  'A daily notebook with a small study partner. Check off tasks in place and keep your daily goal in the margin.'
]
const gate=['Algorithms','Operating Systems','Computer Networks','Database Management Systems','Engineering Mathematics','General Aptitude','Programming and Data Structures','Theory of Computation','Compiler Design','Digital Logic','Computer Organization and Architecture']
const outline=[
  ['Asymptotic analysis','Searching and sorting','Greedy and dynamic programming','Graph algorithms'],
  ['Processes and threads','Synchronization and deadlocks','Scheduling','Memory and file systems'],
  ['Layering and switching','Data link layer','IP addressing and routing','Transport and application protocols'],
  ['Relational model and SQL','Normalization','Indexing','Transactions and concurrency'],
  ['Discrete mathematics','Linear algebra','Calculus','Probability and statistics'],
  ['Verbal aptitude','Quantitative aptitude','Analytical aptitude','Spatial aptitude'],
  ['C programming','Recursion','Arrays and linked structures','Trees and graphs'],
  ['Regular languages','Context-free languages','Turing machines','Undecidability'],
  ['Lexical analysis','Parsing','Syntax-directed translation','Optimization and data flow'],
  ['Boolean algebra','Combinational circuits','Sequential circuits','Number representation'],
  ['Instructions and addressing','Datapath and control','Pipelining','Memory and I/O']
]
const iso=d=>new Date(Date.UTC(2026,11,29+d)).toISOString().slice(0,10)
const dayOf=date=>Math.round((Date.parse(date)-Date.parse(iso(0)))/86400000)
const date=(d,options={weekday:'long',day:'numeric',month:'long'})=>new Date(iso(d)+'T12:00Z').toLocaleDateString('en-GB',{...options,timeZone:'UTC'})
const short=d=>date(d,{day:'numeric',month:'short'})
const pad=n=>String(n).padStart(2,'0')
const clock=n=>(n>=3600?pad(Math.floor(n/3600))+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)
const duration=m=>m>=60?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):m+' min'
const spent=n=>n<60?n+'s':duration(Math.floor(n/60))
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const b=(cmd,text,css='',label='',more='')=>`<button type="button" data-cmd="${cmd}" class="${css}" ${label?'title="'+esc(label)+'" aria-label="'+esc(label)+'"':''} ${more}>${text}</button>`
const icon=(cmd,glyph,label,css='')=>b(cmd,I[glyph],'icon '+css,label)
const line=(left,right,css='')=>`<div class="line ${css}">${left}${right}</div>`
const stack=(a,c)=>`<span class="stack"><strong>${a}</strong><small>${c}</small></span>`
const pick=(cmd,names,value,label)=>`<select aria-label="${label}" data-change="${cmd}">${options(names,value)}</select>`
const options=(names,value)=>names.map(n=>`<option ${n===value?'selected':''}>${esc(n)}</option>`).join('')
const blank=(title,action='')=>`<section class="blank"><h2>${title}</h2>${action}</section>`
const add=()=>b(v===2?"jot":"add",I.Plus+' Add task','add')
const presets=['Study day','First launch','Empty day','Long names','Studying','Paused','Break','Session complete','Focus Mode','Mini Timer']
let v=Math.max(0,designs.indexOf(location.hash.slice(1))), gallery=!designs.includes(location.hash.slice(1))
let page, view, tab, section, day, tasks, subjects, topics, historyLog, mocks, notes, selected, exam, scenario, openGroup, filter, timer, mode, goal, large, companion, showExam, displayMode, preferences, pending, lastFocus, toastTimeout
const newTopics=populated=>outline.flatMap((list,s)=>list.map((name,i)=>({s,name,done:populated&&i<[3,3,2,3,2,4,3,2,2,2,2][s],revised:false})))
function reset(sample){
  scenario=sample
  page='Today';view='Agenda';day=0;tab='Overview';section='Appearance';filter='All topics'; openGroup=0
  mode='Stopwatch';goal=480;large=sample==='Long names';companion=1;showExam=true;displayMode='Design default';preferences={}
  const seed=sample!=='First launch'&&sample!=='Empty day'
  subjects=sample==='First launch'?[]:[...gate]; topics=subjects.length?newTopics(seed):[]
  exam=subjects.length?{name:'GATE CSE',day:39}:null
  mocks=seed?[['Full-length mock 03',-2,72.5],['Full-length mock 02',-9,68],['Full-length mock 01',-16,61.33]]:[]
  tasks=seed?[
    ['Graph traversal',0,'11:30',50],['Page replacement',1,'12:40',40],['Subnetting practice',2,'14:00',60],['Normalization',3,'15:30',30],
    ['Probability drills',4,'08:30',60,0,true],['Binary search trees',6,'09:40',60,0,true],['Quantitative aptitude',5,'10:50',20,0,true],
    ['Minimum spanning trees',0,'09:00',60,1],['Transaction schedules',3,'10:20',50,1],['Pipelining',10,'14:00',40,2],['Mock test 04',5,'09:00',180,4],['Process scheduling',1,'09:00',60,-1,true],['Sorting algorithms',0,'10:30',50,-1,true],['Review mock 03',5,'15:00',40,-1,true],['TCP flow control',2,'11:00',60,3]
  ].map(([name,s,time,min,d=0,done=false],id)=>({name,s,time,min,d,done,id})):[]
  historyLog=seed?tasks.filter(t=>!t.d&&t.done).map(t=>({...t,seconds:t.min*60})):[]
  notes={};selected=null;pending=null
  if(large){
    subjects[0]='Design and Analysis of Algorithms, Advanced Data Structures and Computational Complexity'
    tasks[0].name='Review breadth-first and depth-first traversal of disconnected directed graphs and solve the last ten years of GATE CSE previous-year questions'
    tasks[1].name=tasks[0].name; tasks[1].s=0
  }
  timer={state:'idle',seconds:0,task:null,layout:'main',breakLength:300}
  if(presets.indexOf(sample)>=4){
    begin(current(),23*60+18)
    if(sample==='Paused')pause()
    if(sample==='Break')takeBreak()
    if(sample==='Session complete')finish()
    if(sample==='Focus Mode')timer.layout='focus'
    if(sample==='Mini Timer')timer.layout='mini'
  }
}
const agenda=d=>tasks.filter(t=>t.d===d).sort((a,c)=>a.time.localeCompare(c.time))
const todo=()=>agenda(0).filter(t=>!t.done)
const current=()=>todo().find(t=>t.id===selected)||todo()[0]
const find=id=>tasks.find(t=>t.id===Number(id))
const elapsed=()=>timer.seconds+(timer.state==='running'?Math.floor((performance.now()-timer.since)/1000):0)
const live=()=>['running','paused','break'].includes(timer.state)
const todayTotal=()=>historyLog.reduce((n,t)=>n+t.seconds,0)+(live()?elapsed():0)
const remaining=()=>Math.max(0,timer.breakLength-Math.floor((performance.now()-timer.breakAt)/1000))
const digits=()=>timer.state==='break'?clock(remaining()):clock(timer.limit?Math.max(0,timer.limit-elapsed()):elapsed())
const statusText=()=>({running:'Studying',paused:'Paused',break:'On break',finished:'Session complete'})[timer.state]
function begin(t,seconds=0){
  timer={state:'running',task:{...t},since:performance.now(),seconds,layout:'main',breakLength:mode==='50 / 10'?600:300,
    limit:mode==='Stopwatch'?0:mode==='Countdown'?t.min*60:parseInt(mode)*60}
  page='Today'
}
function pause(){timer.seconds=elapsed();timer.state='paused'}
function resume(){
  if(timer.limit&&elapsed()>=timer.limit)timer.limit+=mode==='Countdown'?0:parseInt(mode)*60
  timer.since=performance.now();timer.state='running'
}
function takeBreak(){pause();timer.state='break';timer.breakAt=performance.now()}
function finish(){
  pause();timer.state='finished';timer.layout='main';page='Today'
  historyLog.push({...timer.task,seconds:timer.seconds})
}
function tick(){
  if(timer.state==='break'&&!remaining()){pause();render();say('Break finished. Resume when ready.')}
  if(timer.state==='running'&&timer.limit&&elapsed()>=timer.limit){
    if(mode==='Countdown')finish()
    else takeBreak()
    render();say(statusText())
  }
  document.querySelectorAll('[data-time]').forEach(el=>el.textContent=digits())
  document.querySelectorAll('[data-total]').forEach(el=>el.textContent=spent(todayTotal()))
  document.querySelectorAll('.meter').forEach(el=>el.style.setProperty('--amount',Math.min(100,todayTotal()/60/goal*100)+'%'))
}
let artId=0
function portrait(mood='idle',index=companion){
  if(index<0)return ''
  const id='pic'+(++artId)
  return portraits[index].art[mood].replaceAll(/([_a-zA-Z0-9:-]+)mask(?=["\)])/g,id+'mask').replaceAll(/([_a-zA-Z0-9:-]+)print(?=["\)])/g,id+'print')
}
function say(text,undo){
  clearTimeout(toastTimeout);notice.innerHTML=esc(text)+(undo?' '+b('undo',I.Undo2+' Undo'):'')
  toastTimeout=setTimeout(()=>notice.replaceChildren(),4300)
}
reset('Study day')

function celebrate(){
  const art=document.querySelector('.portrait')
  if(!art)return
  art.innerHTML=portrait('happy')
  setTimeout(()=>{if(art.isConnected)art.innerHTML=portrait()},2300)
}

function show(title,body,save,button='Save'){
  if(!modal.open)lastFocus=document.activeElement?.dataset.cmd
  modal.innerHTML=line('<h2>'+title+'</h2>',icon('close','X','Close'),'dialoghead')+(save?`<form><div class="fields">${body}</div><footer><button class="primary">${button}</button></footer></form>`:body)
  modal.setAttribute('aria-label',title)
  if(!modal.open)modal.showModal()
  const form=modal.querySelector('form')
  if(form)form.onsubmit=e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(form))
    if(save(data)===false)return
    closeDialog();render()
  }
  modal.querySelector('input,textarea,select,.menu button')?.focus()
}
function closeDialog(){
  modal.close();modal.replaceChildren()
  if(lastFocus)root.querySelector('[data-cmd="'+CSS.escape(lastFocus)+'"]')?.focus({preventScroll:true})
}
const menu=items=>'<div class="menu">'+items.map(([cmd,label,info])=>b(cmd,'<span>'+esc(label)+'</span>'+(info?'<small>'+esc(info)+'</small>':I.ChevronRight))).join('')+'</div>'
const input=(name,label,value='',type='text',more='')=>`<label>${label}<input type="${type}" required name="${name}" value="${esc(value)}" ${type==='text'?'pattern=".*\\S.*" maxlength="160"':''} ${more}></label>`
const subjectField=s=>`<label>Subject<select name="s">${subjects.map((name,i)=>`<option value="${i}" ${i===s?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`
const area=(text,label='Notes')=>`<label>${label}<textarea name="notes">${esc(text)}</textarea></label>`
const dateField=d=>input('date','Date',iso(d),'date','min="2000-01-01" max="2099-12-31"')
const nextId=()=>tasks.length
const nextStart=t=>t?Math.min(1430,Number(t.time.slice(0,2))*60+Number(t.time.slice(-2))+t.min+10):540
function editor(t,topic){
  if(!subjects.length)return subjectEditor()
  const d=t?.d??(page==='Planner'?day:0)
  const existing=agenda(d).at(-1)
  const start=nextStart(existing)
  show(t?'Edit task':'Add task',input('name','Task',t?.name||topic?.name||'','text','placeholder="What will you study?"')+subjectField(t?.s??topic?.s??0)+
    '<div class="fields3">'+dateField(d)+input('time','Start',t?.time??pad(Math.floor(start/60))+':'+pad(start%60),'time')+input('min','Minutes',t?.min??50,'number','min="1" max="720"')+'</div>'+
    '<details><summary>More details</summary><label>Priority<select name="priority">'+options(['Normal','High','Low'],t?.priority)+'</select></label>'+area(t?.notes,'Notes and checklist')+'</details>',data=>{
      const value={...data,s:+data.s,min:+data.min,d:dayOf(data.date),name:data.name.trim()}
      if(t)Object.assign(t,value)
      else {
        tasks.push({...value,id:nextId(),done:false})
        if(page==='Today'&&!value.d&&!live())selected=tasks.at(-1).id
      }
      if(page==='Planner')day=value.d
      say((t?'Task updated':'Task added')+' · '+short(value.d))
    },t?'Save changes':'Add task')
}
function subjectEditor(id){
  show(id==null?'Custom subject':'Edit subject',input('name','Subject name',subjects[id]||'','text','placeholder="e.g. Discrete mathematics"'),data=>{
    if(id==null)subjects.push(data.name.trim())
    else subjects[id]=data.name.trim()
    say(id==null?'Subject added':'Subject updated')
  },id==null?'Add subject':'Save')
}
function search(){
  const actions=[...['Today','Planner','Progress','Settings'].map(name=>['page:'+name,'Go to '+name]),
    ['tab:Syllabus','Open syllabus'],['tab:Mock tests','Open mock tests'],['section:Cloud','Cloud & study groups'],['section:Distractions','Focus Guard & app limits'],['add','Add task'],['scenarios','Change sample'],['gallery','Compare designs'],
    ...(live()?[['focus','Focus Mode'],['mini','Mini Timer']]:[]),
    ...tasks.map(t=>['edit:'+t.id,t.name,short(t.d)]),...subjects.map((s,i)=>['subject:'+i,s,'Subject'])]
  show('Search Studyline','<input type="search" aria-label="Search" placeholder="Search pages, tasks and subjects"><div class="results"></div>')
  const field=modal.querySelector('input'),results=modal.querySelector('.results')
  field.oninput=()=>{
    const list=actions.filter(([,name])=>name.toLowerCase().includes(field.value.trim().toLowerCase()))
    results.innerHTML=list.length?menu(list):'<p>No matches</p>'
  }
  field.oninput()
  modal.onkeydown=e=>{
    if(!modal.contains(field))return
    const rows=[field,...results.querySelectorAll('button')]
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();rows[(rows.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus()
    }else if(e.target===field&&e.key==='Enter'){e.preventDefault();rows[1]?.click()}
  }
}
function analytics(){
  const bySubject=subjects.map((s,i)=>[s,historyLog.filter(t=>t.s===i).reduce((n,t)=>n+t.seconds,0)]).filter(([,n])=>n)
  show('Detailed analytics',line('<h3>Today · '+spent(todayTotal())+'</h3>',b('record',I.Plus+' Log session'))+
    records()+'<details><summary>By subject · finished intervals</summary>'+bySubject.map(([name,n])=>pref(esc(name),spent(n))).join('')+'</details>'+
    '<details><summary>Last 7 days</summary>'+weekData().map((m,i)=>pref(short(i-6),duration(m))).join('')+'</details>'+b('section:Local data','Reports and exports'+I.ArrowRight))
}
function dialogFor(cmd,arg){
  const id=arg==null?null:Number(arg)
  const t=current()
  const d=day
  switch(cmd){
    case 'search':return search()
    case 'scenarios':return show('Load sample', '<p>Replaces this temporary study day.</p>'+menu(presets.map((n,i)=>['sample:'+i,n,scenario===n?'Selected':''])))
    case 'art':return show('Choose companion',arts())
    case 'subject':return subjectEditor(id)
    case 'free':return show('Choose subject',menu(subjects.map((name,i)=>['freestart:'+i,name])))
    case 'taskmenu':return show('Study next',menu([['edit:'+t.id,'Edit task'],['check:'+t.id,'Complete task'],['choose','Change task'],['free','Study by subject']])+pref('Timer',pick('timer',modes,mode,'Timer mode')))
    case 'choose':return show('Change task',menu(todo().map(item=>['choose:'+item.id,item.name,item.time])))
    case 'add':return editor()
    case 'edit':return editor(find(id))
    case 'plan':return editor(null,topics[id])
    case 'session':return show('Session details',area(timer.task.notes)+subjectField(timer.task.s),data=>Object.assign(timer.task,{notes:data.notes,s:+data.s}))
    case 'notes':return show('Daily notes · '+short(d),area(notes[d],'Notes for this day'),data=>{notes[d]=data.notes;say('Notes saved')})
    case 'copy':return show('Copy schedule',dateField(d-1)+'<p>Add a copy of each task to '+date(d)+'.</p><small role="alert"></small>',data=>{
      const items=agenda(dayOf(data.date))
      if(!items.length||dayOf(data.date)===d){modal.querySelector('[role=alert]').textContent='Choose a different day with tasks.';return false}
      items.forEach(item=>tasks.push({...item,d,done:false,id:nextId()}));say('Copied '+items.length+' tasks')
    },'Copy tasks')
    case 'exam':return show('Exam countdown',input('name','Exam',exam?.name||'GATE CSE')+dateField(exam?.day??39),data=>{exam={name:data.name,day:dayOf(data.date)};showExam=true})
    case 'newtopic':return subjects.length?show('Add topic',input('name','Topic')+subjectField(0),data=>{topics.push({name:data.name,s:+data.s,done:false});openGroup=+data.s;filter='All topics'}):subjectEditor()
    case 'mock':return show('Record score',input('name','Test name')+dateField(0)+input('score','Score out of 100','','number','step="0.01" min="-100" max="100"'),data=>{mocks.push([data.name,dayOf(data.date),+data.score]);mocks.sort((a,c)=>c[1]-a[1])})
    case 'analytics':return analytics()
    case 'stats':return id===6?analytics():show(date(id-6),'<h2>'+duration(weekData()[id])+' studied</h2>'+b('day:'+(id-6),'Open Planner'+I.ArrowRight))
    case 'record':{
      if(!subjects.length)return subjectEditor()
      const entry=historyLog[id]
      return show(entry?'Edit interval':'Log session',input('name','Session',entry?.name)+subjectField(entry?.s??0)+input('seconds','Studied seconds',entry?.seconds??1800,'number','min="0" max="86400"')+area(entry?.notes),data=>{
        historyLog[id??historyLog.length]={...data,s:+data.s,seconds:+data.seconds};say('Interval saved')
      })
    }
    case 'limits':return show('App limits','<p>Windows app limits and allowed sites are available during study. This preview leaves your apps alone.</p>'+b('section:Distractions','View distractions settings'+I.ArrowRight))
  }
}

// Companion can capture a task without leaving the checklist.
function jot(){
  const queue=document.querySelector('.queue')
  if(!queue)return editor()
  if(queue.querySelector('.quick'))return queue.querySelector('input').focus()
  queue.querySelector('.qhead').insertAdjacentHTML('afterend',
    '<form class="quick"><input aria-label="New task" name="name" maxlength="160" required placeholder="What will you study?">'+
    '<select name="s" aria-label="Subject">'+subjects.map((s,i)=>'<option value="'+i+'">'+esc(s)+'</option>').join('')+'</select>'+
    '<div class="aux">'+b('canceljot','Cancel')+'<button class="primary">Add · 50 min</button></div></form>')
  const form=queue.querySelector('.quick')
  form.onsubmit=e=>{
    e.preventDefault()
    const name=form.elements.name.value.trim()
    if(!name)return form.elements.name.focus()
    const last=agenda(0).at(-1)
    const minute=nextStart(last)
    const id=nextId()
    tasks.push({name,id,s:+form.elements.s.value,d:0,min:50,time:pad(Math.floor(minute/60))+':'+pad(minute%60),done:false})
    selected=id;render('start');say('Added to today · '+tasks[id].time)
  }
  form.querySelector('input').focus()
}

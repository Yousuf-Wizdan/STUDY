// Run this expression in a disposable browser tab on Studyline.html at each target viewport.
// It resets the in-memory sample and drives the same buttons as the visible interface.
(async()=>{
  const errors=[],width=innerWidth,height=innerHeight
  const $=selector=>document.querySelector(selector)
  const button=cmd=>$('[data-cmd="'+cmd+'"]')
  const click=cmd=>{
    const el=button(cmd)
    if(!el)throw Error('Missing control '+cmd+' in '+document.title)
    el.click()
  }
  const change=(cmd,value)=>{
    const el=$('[data-change="'+cmd+'"]')
    el.value=value
    el.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const submit=fields=>{
    const form=$('dialog form')
    Object.entries(fields).forEach(([key,value])=>form.elements[key].value=value)
    form.requestSubmit()
    if(modal.open)throw Error('Could not submit '+JSON.stringify(fields))
  }
  let count=0
  function check(label,...actions){
    count++
    const problem=message=>errors.push([v,label,message])
    for(const element of [document.documentElement,$('.workspace'),$('.shell'),$('.stage'),$('.nav'),$('dialog[open]'),$('.panel'),$('.lead'),$('.actions'),$('.today'),$('.focus'),$('.mini')]){
      if(element&&element.scrollWidth-element.clientWidth>2)problem('overflow '+element.className+' '+(element.scrollWidth-element.clientWidth))
    }
    for(const cmd of actions){
      const el=button(cmd)
      if(!el){problem('Missing '+cmd);continue}
      const box=el.getBoundingClientRect()
      if(box.top<0||box.left<0||box.bottom>height+1||box.right>width+1||!box.width||document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('button')!==el)problem('Inaccessible '+cmd+' '+Math.round(box.bottom))
    }
    const btn=$('.fields+footer button')
    if(btn&&btn.getBoundingClientRect().bottom>height)problem('Save below fold')
    const portrait=$('.portrait'),exam=$('.dayhead .exam')
    if(portrait&&exam&&portrait.getBoundingClientRect().left<exam.getBoundingClientRect().right&&portrait.getBoundingClientRect().top<exam.getBoundingClientRect().bottom)problem('Portrait overlap')
  }
  if(!gallery)act('gallery')
  click('reset')
  await document.fonts.ready
  for(const i of [0,1,2]){
    if(i)click('gallery')
    click('design:'+i)
    for(const sample of [0,3]){
      act('sample:'+sample)
      check('Today '+sample,'start',i===2?'jot':'add','taskmenu')
      click('start')
      check('Running '+sample,'toggle','finish','focus','mini','break')
      click('toggle')
      check('Paused '+sample,'toggle','finish')
      click('break')
      check('Break '+sample,'toggle','finish')
      click('toggle')
      click('focus')
      check('Focus '+sample,'restore','toggle','finish')
      click('restore')
      click('mini')
      check('Mini '+sample,'restore','toggle','finish')
      click('toggle');click('toggle');click('restore')
      click('finish')
      check('Finished '+sample,'complete','later')
      click('later')
      click('start');click('finish');click('complete')
      if(!find(0).done)throw Error('Completion')
      click('undo')
      click('choose:1')
      if(current().id!==1)throw Error('Selection')
      if(i===2){click('jot');click('canceljot');document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'n',bubbles:true}))}
      else click('add')
      check('Quick add '+sample)
      submit({name:'Review heaps'})
      if(!todo().some(t=>t.name==='Review heaps'))throw Error('Task creation')
      click('page:Planner')
      for(const name of ['Agenda','Board','Day','Week','Month']){
        change('view',name);check(name+' '+sample,'add')
      }
      change('view','Agenda')
      click('notes');submit({notes:'Review joins'})
      click('copy');submit({})
      if(!notes[0]||agenda(0).length!==11)throw Error('Notes or schedule')
      click('page:Progress');check('Overview '+sample)
      click('analytics');check('Analytics '+sample);click('close')
      click('tab:Syllabus');check('Syllabus '+sample)
      const done=topics[0].done
      click('topic:0')
      if(topics[0].done===done)throw Error('Topic')
      click('tab:Mock tests');check('Mocks '+sample)
      click('mock');submit({name:'Test',score:77})
      if(mocks[0][2]!==77)throw Error('Mock')
      click('settings');check('Settings '+sample)
      click('art:0')
      for(const name of sections.slice(1)){
        click('section:'+name);check(name+' '+sample)
      }
    }
    act('sample:1');check('First launch','gate','subject')
    click('gate');check('Empty','add','free')
    if(subjects.length!==11||topics.length!==44)throw Error('GATE setup')
    click('page:Planner');check('Empty planner')
    click('page:Progress');check('Empty progress')
    act('sample:1');click('subject');submit({name:'Discrete Mathematics'})
    if(subjects.length!==1)throw Error('Subject')
    click('free');click('freestart:0');click('finish');click('later')
    act('sample:0')
  }
  return {width,height,count,errors}
})()

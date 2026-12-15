import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { cpus, tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron } from 'playwright'
const results=[]
for(let trial=0;trial<3;trial++){
  const folder=await mkdtemp(join(tmpdir(),'studyline-perf-'))
  const executablePath=process.env.STUDYLINE_E2E_EXE
  const start=performance.now()
  const app=await electron.launch({executablePath,args:[...(executablePath?[]:['.']),'--user-data-dir='+folder]})
  try{
    const window=await app.firstWindow()
    await window.getByRole('heading',{name:'Today',exact:true}).waitFor()
    const startupMs=performance.now()-start
    const state=await window.evaluate(()=>window.studyline.read())
    assert.equal(state.active,null)
    assert.equal(state.data.sessions.length,0)
    await new Promise(resolve=>setTimeout(resolve,1500))
    const before=await app.evaluate(({app})=>app.getAppMetrics())
    const idleStart=performance.now()
    await new Promise(resolve=>setTimeout(resolve,5000))
    const after=await app.evaluate(({app})=>app.getAppMetrics())
    const elapsed=(performance.now()-idleStart)/1000
    const cpuSeconds=after.reduce((sum,proc)=>sum+Math.max(0,proc.cpu.cumulativeCPUUsage-(before.find(p=>p.pid===proc.pid)?.cpu.cumulativeCPUUsage??proc.cpu.cumulativeCPUUsage)),0)
    const workingSetMiB=after.reduce((sum,proc)=>sum+proc.memory.workingSetSize/1024,0)
    results.push({startupMs:Math.round(startupMs),workingSetMiB:Math.round(workingSetMiB),oneCoreCpuPercent:Number((100*cpuSeconds/elapsed).toFixed(2))})
  }finally{
    await app.evaluate(({app})=>app.exit(0)).catch(()=>{})
    await app.close().catch(()=>{})
    await rm(folder,{recursive:true,force:true,maxRetries:6,retryDelay:100})
  }
}
console.log(JSON.stringify({cores:cpus().length,failures:0,scope:'Empty profile, Today visible, idle with no active study or cloud',results},null,2))


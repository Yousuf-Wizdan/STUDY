import { _electron as electron } from 'playwright'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

if(process.platform!=='win32')throw new Error('This check requires Windows')
const folder=await mkdtemp(join(tmpdir(),'studyline-taskbar-'))
const executable=process.env.STUDYLINE_E2E_EXE
const env={...process.env}
delete env.ELECTRON_RUN_AS_NODE
const app=await electron.launch({executablePath:executable?resolve(executable):undefined,args:[...(executable?[]:['.']),'--user-data-dir='+folder],env})
try{
  const page=await app.firstWindow()
  await page.getByRole('heading',{name:'Today',exact:true}).waitFor({timeout:20000})
  const details=await app.evaluate(({app,BrowserWindow})=>({
    handle:BrowserWindow.getAllWindows()[0].getNativeWindowHandle().readBigUInt64LE().toString(),
    packaged:app.isPackaged,
    exe:process.execPath
  }))
  const icon=details.packaged?details.exe:resolve('dist/desktop/icon.ico')
  const launch=details.packaged?[details.exe]:[details.exe,resolve('.')]
  process.stdout.write(execFileSync('powershell.exe',['-NoProfile','-File',resolve('tests/taskbar-properties.ps1'),details.handle,icon,...launch],{encoding:'utf8'}))
}finally{
  const exited=new Promise(resolve=>app.process().once('exit',resolve))
  await app.evaluate(({app})=>app.exit(0))
  await exited
  await rm(folder,{recursive:true,force:true,maxRetries:10,retryDelay:200})
}

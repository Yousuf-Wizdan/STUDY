import { spawn, type ChildProcess } from 'node:child_process'
import { join } from 'node:path'

const script=String.raw`
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class StudylineForeground {
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
}
"@
while ($true) {
  [uint32]$owner = 0
  [void][StudylineForeground]::GetWindowThreadProcessId([StudylineForeground]::GetForegroundWindow(), [ref]$owner)
  $process = Get-Process -Id $owner -ErrorAction SilentlyContinue
  if ($process) { Write-Output $process.ProcessName }
  Start-Sleep -Seconds 3
}
`
export class Foreground {
  private child:ChildProcess|null=null
  start(onApp:(name:string)=>void){
    if(this.child||process.platform!=='win32')return
    const executable=join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
    const child=spawn(executable,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,stdio:['ignore','pipe','ignore']})
    this.child=child
    let pending=''
    child.stdout?.setEncoding('utf8').on('data',(chunk:string)=>{
      const lines=(pending+chunk).split('\n')
      pending=lines.pop()??''
      for(const line of lines){const name=line.trim();if(name)onApp(name)}
    })
    const done=()=>{if(this.child===child)this.child=null}
    child.on('exit',done)
    child.on('error',done)
  }
  stop(){this.child?.kill();this.child=null}
}


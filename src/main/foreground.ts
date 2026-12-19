import { spawn, type ChildProcess } from 'node:child_process'
import { join } from 'node:path'
import { createInterface } from 'node:readline'

const script=String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class StudylineForeground {
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
 [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int cmd);
}
"@
while ($true) {
  $window = [StudylineForeground]::GetForegroundWindow()
  [uint32]$owner = 0
  [void][StudylineForeground]::GetWindowThreadProcessId($window, [ref]$owner)
  $process = Get-Process -Id $owner -ErrorAction SilentlyContinue
  [Console]::WriteLine("$owner|$($process.ProcessName)")
  $action = [Console]::ReadLine()
  if ($null -eq $action) { break }
  if ($action -eq 'minimize' -and $window -eq [StudylineForeground]::GetForegroundWindow()) {
    [uint32]$current = 0
    [void][StudylineForeground]::GetWindowThreadProcessId($window, [ref]$current)
    if ($current -eq $owner) { [void][StudylineForeground]::ShowWindowAsync($window, 6) }
  }
  if ($action -eq 'monitor') { Start-Sleep -Seconds 3 } else { Start-Sleep -Milliseconds 300 }
}
`
export class Foreground {
  private child:ChildProcess|null=null
  private timeout?:ReturnType<typeof setTimeout>
  start(onApp:(name:string,pid:number)=>'minimize'|'allow'|'monitor',onFailure:()=>void){
    if(this.child)return
    if(process.platform!=='win32'){onFailure();return}
    const executable=join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
    const child=spawn(executable,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,stdio:['pipe','pipe','ignore']})
    this.child=child
    const failed=()=>{
      if(this.child!==child)return
      this.stop()
      onFailure()
    }
    child.on('exit',failed)
    child.on('error',failed)
    child.stdin.on('error',failed)
    this.timeout=setTimeout(failed,10000)
    createInterface({input:child.stdout}).on('line',line=>{
      if(this.child!==child)return
      this.timeout?.refresh()
      const [pid,name]=line.split('|')
      try{
        const action=onApp(name,Number(pid))
        if(this.child===child)child.stdin.write(action+'\n')
      }catch{failed()}
    })
  }
  stop(){
    clearTimeout(this.timeout)
    this.child?.kill()
    this.child=null
  }
}

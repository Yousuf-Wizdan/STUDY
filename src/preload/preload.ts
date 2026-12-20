import type { CloudState } from '../shared/cloud'
import { contextBridge, ipcRenderer } from 'electron'
import type { Desktop, Snapshot } from '../shared/model'
const bridge: Desktop = {
  pairingKey:()=>ipcRenderer.invoke('study:pairing-key'),
  read:()=>ipcRenderer.invoke('study:read'),
  command:command=>ipcRenderer.invoke('study:command',command),
  watch(listener){
    const receive=(_event:Electron.IpcRendererEvent,snapshot:Snapshot)=>listener(snapshot)
    ipcRenderer.on('study:snapshot',receive)
    return ()=>ipcRenderer.removeListener('study:snapshot',receive)
  },
  cloud:command=>ipcRenderer.invoke('study:cloud',command),
  watchCloud(listener){
    const receive=(_event:Electron.IpcRendererEvent,state:CloudState)=>listener(state)
    ipcRenderer.on('study:cloud-state',receive)
    return ()=>ipcRenderer.removeListener('study:cloud-state',receive)
  },
  palette(listener){
    const receive=()=>listener()
    ipcRenderer.on('study:palette',receive)
    return ()=>ipcRenderer.removeListener('study:palette',receive)
  }
}
contextBridge.exposeInMainWorld('studyline',bridge)


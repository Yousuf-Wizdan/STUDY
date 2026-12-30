import { app, BrowserWindow, type BrowserWindowConstructorOptions } from 'electron'
import { join } from 'node:path'

export const appId = 'app.studyline.desktop'

export function appIcon() {
  if (process.platform !== 'win32') return join(__dirname, 'icon.png')
  // Windows needs a real file outside app.asar for pinned shortcuts and relaunch.
  return join(app.isPackaged ? process.resourcesPath : __dirname, 'icon.ico')
}

export function createStudyWindow(options: BrowserWindowConstructorOptions) {
  const icon = appIcon()
  const window = new BrowserWindow({ ...options, icon })
  if (process.platform === 'win32') window.setAppDetails({ appId, appIconPath: icon })
  return window
}

import { app, BrowserWindow, type BrowserWindowConstructorOptions } from 'electron'
import { join } from 'node:path'

export const appId = 'app.studyline.desktop'

export function appIcon() {
  if (process.platform !== 'win32') return join(__dirname, 'icon.png')
  // Load the multi-size window and tray icon from outside app.asar.
  return join(app.isPackaged ? process.resourcesPath : __dirname, 'icon.ico')
}

export function createStudyWindow(options: BrowserWindowConstructorOptions) {
  const icon = appIcon()
  const window = new BrowserWindow({ ...options, icon })
  if (process.platform === 'win32') {
    // The portable launcher deletes its extracted executable and ICO on exit.
    // Point Explorer at the permanent launcher and its embedded Study S instead.
    const launcher = (app.isPackaged && process.env.PORTABLE_EXECUTABLE_FILE) || process.execPath
    window.setAppDetails({
      appId,
      appIconPath: app.isPackaged ? launcher : icon,
      relaunchCommand: app.isPackaged ? `"${launcher}"` : `"${launcher}" "${app.getAppPath()}"`,
      relaunchDisplayName: app.getName()
    })
  }
  return window
}

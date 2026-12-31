import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { createStudyWindow } from '../src/main/branding'

const setAppDetails = vi.hoisted(() => vi.fn())
const app = vi.hoisted(() => ({ isPackaged: true, getName: () => 'Studyline', getAppPath: () => 'C:\\Study Projects\\Studyline' }))
vi.mock('electron', () => ({
  app,
  BrowserWindow: class {
    setAppDetails = setAppDetails
  }
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const installed = 'C:\\Program Files\\Studyline\\Studyline.exe'
const portable = 'D:\\My Apps\\Studyline Portable.exe'

it.each([
  { packaged: true, wrapper: undefined, target: installed },
  { packaged: true, wrapper: portable, target: portable },
  { packaged: false, wrapper: undefined, target: installed }
])('sets a persistent Windows taskbar icon and launch command ($packaged, $wrapper)', ({ packaged, wrapper, target }) => {
  vi.stubGlobal('process', {
    ...process, platform: 'win32', execPath: installed, resourcesPath: 'resources',
    env: { PORTABLE_EXECUTABLE_FILE: wrapper }
  })
  app.isPackaged = packaged
  createStudyWindow({ show: false })
  expect(setAppDetails).toHaveBeenCalledWith({
    appId: 'app.studyline.desktop',
    appIconPath: packaged ? target : join(__dirname, '../src/main/icon.ico'),
    relaunchCommand: packaged ? `"${target}"` : `"${target}" "${app.getAppPath()}"`,
    relaunchDisplayName: 'Studyline'
  })
})

import { app, dialog } from 'electron'
import { startDictation } from './dictation/index.ts'
import { registerIpcHandlers } from './ipc/index.ts'
import { startServer } from './server/index.ts'
import { createTray } from './tray/index.ts'
import { openHomeWindow } from './windows/index.ts'

if (!app.requestSingleInstanceLock()) {
  app.quit()
}
else {
  let ready = false
  let showRequested = false
  app.on('second-instance', () => {
    if (ready)
      void openHomeWindow()
    else
      showRequested = true
  })

  app.whenReady()
    .then(async () => {
      // 设置接口由渲染服务提供，必须先起服务
      const { general, asr } = await startServer()
      registerIpcHandlers()
      createTray()
      startDictation()

      ready = true
      await openHomeWindow(showRequested || !asr.sk || !general.silentStart)
    })
    .catch((error) => {
      dialog.showErrorBox('Startup failed', String(error))
      app.quit()
    })
}

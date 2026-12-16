import type { DictationState } from '../../renderer/shared/ipc.ts'
import { app, clipboard, ipcMain, Notification } from 'electron'
import { APP_URL } from '../server/index.ts'
import { getWindows } from '../windows/index.ts'
import { record, transcribe } from './asr.ts'
import { paste, startHotkey } from './hotkey.ts'

export function startDictation() {
  const state: DictationState = { phase: 'idle', lastText: '' }
  let session: ReturnType<typeof record> | undefined
  let quitting = false

  const homeURL = new URL('/', APP_URL).href
  ipcMain.on('dictation:subscribe', (event) => {
    if (event.senderFrame?.url === homeURL)
      event.reply('dictation:state', state)
  })

  function update(phase: DictationState['phase']) {
    state.phase = phase
    for (const { win } of getWindows()) {
      if (win.webContents.getURL() === homeURL)
        win.webContents.send('dictation:state', state)
    }
  }

  function begin() {
    if (state.phase !== 'idle')
      return
    update('recording')
    session = record()
    // 松键时统一处理录音错误，包括麦克风尚未打开就已松键的情况。
    session.catch(() => {})
  }

  async function end() {
    const current = session
    session = undefined
    if (!current)
      return

    update('working')
    try {
      const pcm = await (await current).stop()
      const text = await transcribe(pcm)
      if (text && !quitting) {
        state.lastText = text
        clipboard.writeText(text)
        paste()
      }
    }
    catch (error) {
      if (!quitting && Notification.isSupported()) {
        const body = error instanceof Error
          ? error.message
          : String(error)
        new Notification({ title: '语音输入失败', body }).show()
      }
    }
    finally {
      if (!quitting)
        update('idle')
    }
  }

  const stopHotkey = startHotkey(begin, end)
  app.once('before-quit', () => {
    quitting = true
    stopHotkey()
    void session?.then(mic => mic.stop()).catch(() => {})
  })
}

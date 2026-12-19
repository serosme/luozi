import type { DictationState } from '../../renderer/shared/ipc.ts'
import { app, clipboard, ipcMain, Notification } from 'electron'
import { APP_URL } from '../server/index.ts'
import { getWindows } from '../windows/index.ts'
import { record, transcribe } from './asr.ts'
import { startHotkey } from './hotkey.ts'

const MAX_RECORDING_MS = 120_000

export function startDictation() {
  const state: DictationState = { phase: 'idle', lastText: '' }
  let session: ReturnType<typeof record> | undefined
  let limit: NodeJS.Timeout | undefined
  let quitting = false

  const homeURL = new URL('/', APP_URL).href
  ipcMain.on('dictation:subscribe', (event) => {
    if (event.senderFrame?.url === homeURL)
      event.reply('dictation:state', state)
  })

  function update(phase: DictationState['phase']) {
    if (quitting)
      return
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
    limit = setTimeout(cancel, MAX_RECORDING_MS)
    // 松键时统一处理录音错误，包括麦克风尚未打开就已松键的情况。
    session.catch(() => {})
  }

  function stopRecording() {
    clearTimeout(limit)
    const current = session
    session = undefined
    return current?.then(mic => mic.stop())
  }

  function cancel() {
    void stopRecording()?.catch(() => {}).finally(() => update('idle'))
  }

  const hotkey = startHotkey(begin, end)

  async function end() {
    const pending = stopRecording()
    if (!pending)
      return
    update('working')
    try {
      const pcm = await pending
      if (quitting)
        return
      const text = await transcribe(pcm)
      if (text && !quitting) {
        state.lastText = text
        clipboard.writeText(text)
        hotkey.paste()
      }
    }
    catch (error) {
      if (!quitting && Notification.isSupported()) {
        const body = error instanceof Error
          ? error.message
          : String(error)
        new Notification({ title: 'Dictation failed', body }).show()
      }
    }
    finally {
      update('idle')
    }
  }

  app.once('before-quit', () => {
    quitting = true
    hotkey.stop()
    cancel()
  })
}

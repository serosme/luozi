import { uIOhook, UiohookKey } from 'uiohook-napi'

export function startHotkey(down: () => unknown, up: () => unknown) {
  let timer: NodeJS.Timeout | undefined
  let restore: NodeJS.Timeout | undefined
  let armed = false

  uIOhook.on('keydown', (e) => {
    if (e.keycode !== UiohookKey.CapsLock || armed || timer)
      return

    timer = setTimeout(() => {
      timer = undefined
      armed = true
      down()
    }, 120)
  })

  uIOhook.on('keyup', (e) => {
    if (e.keycode !== UiohookKey.CapsLock)
      return

    clearTimeout(timer)
    timer = undefined

    if (!armed)
      return

    armed = false
    void up()
    restore = setTimeout(() => uIOhook.keyTap(UiohookKey.CapsLock, []), 50)
  })

  uIOhook.start()
  return () => {
    clearTimeout(timer)
    clearTimeout(restore)
    uIOhook.stop()
  }
}

export function paste(): void {
  uIOhook.keyTap(UiohookKey.V, [UiohookKey.Ctrl])
}

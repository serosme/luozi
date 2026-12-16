import { BrowserWindow, ipcMain } from 'electron'

export function registerIpcHandlers() {
  ipcMain.handle('window:hide', event => BrowserWindow.fromWebContents(event.sender)?.hide())
}

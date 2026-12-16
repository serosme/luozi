// @ts-check
const { contextBridge, ipcRenderer } = require('electron')

/** @type {import('../renderer/shared/ipc.ts').ElectronAPI} */
const api = {
  onDictationState(callback) {
    /** @param {Electron.IpcRendererEvent} _event @param {import('../renderer/shared/ipc.ts').DictationState} state */
    const listener = (_event, state) => callback(state)
    ipcRenderer.on('dictation:state', listener)
    ipcRenderer.send('dictation:subscribe')
    return () => ipcRenderer.removeListener('dictation:state', listener)
  },
  hideWindow: () => ipcRenderer.invoke('window:hide'),
}

contextBridge.exposeInMainWorld('electronAPI', api)

export interface DictationState {
  phase: 'idle' | 'recording' | 'working'
  lastText: string
}

/** preload 用 contextBridge 暴露给 window.electronAPI 的形状 */
export interface ElectronAPI {
  onDictationState: (callback: (state: DictationState) => void) => () => void
  hideWindow: () => Promise<void>
}

import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      runSystemTool: (command: string, args: string[]) => Promise<{ stdout: string; stderr: string }>
    }
  }
}

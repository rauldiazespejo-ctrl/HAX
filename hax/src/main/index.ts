import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { spawn } from 'child_process'

let backendProcess: ReturnType<typeof spawn> | null = null

function startBackend(): void {
  const backendPath = is.dev
    ? join(__dirname, '../../backend/server.js')
    : join(process.resourcesPath, 'backend/server.js')

  backendProcess = spawn('node', [backendPath], {
    env: { ...process.env, PORT: '3001' },
    stdio: 'pipe'
  })

  backendProcess.stdout?.on('data', (data) => {
    console.log(`[backend] ${data}`)
  })

  backendProcess.stderr?.on('data', (data) => {
    console.error(`[backend-err] ${data}`)
  })
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0a0a0f',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('ai.zencoder.hax')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchShortcuts(window)
  })

  startBackend()

  setTimeout(createWindow, 1500)

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (backendProcess) {
    backendProcess.kill()
  }
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

ipcMain.handle('run-system-tool', async (_, command: string, args: string[]) => {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, { shell: false })
    let stdout = ''
    let stderr = ''

    proc.stdout.on('data', (d) => (stdout += d.toString()))
    proc.stderr.on('data', (d) => (stderr += d.toString()))
    proc.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr })
      else reject(new Error(stderr || `Exit code ${code}`))
    })
    proc.on('error', reject)
  })
})

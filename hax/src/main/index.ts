import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { spawn } from 'child_process'
import { randomBytes } from 'crypto'

let backendProcess: ReturnType<typeof spawn> | null = null
const IPC_ALLOWLIST = new Set(['which'])
const sessionToken = randomBytes(24).toString('hex')
const evidenceHmacKey = randomBytes(32).toString('hex')

function startBackend(): void {
  const backendPath = !app.isPackaged
    ? join(__dirname, '../../backend/server.js')
    : join(process.resourcesPath, 'backend/server.js')

  backendProcess = spawn('node', [backendPath], {
    env: {
      ...process.env,
      PORT: '3001',
      HAX_API_TOKEN: sessionToken,
      HAX_EVIDENCE_HMAC_KEY: evidenceHmacKey
    },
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
      sandbox: true,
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

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.webContents.session.webRequest.onBeforeSendHeaders(
    { urls: ['http://127.0.0.1:3001/*', 'http://localhost:3001/*'] },
    (details, callback) => {
      details.requestHeaders['x-hax-token'] = sessionToken
      callback({ requestHeaders: details.requestHeaders })
    }
  )
}

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('ai.zencoder.hax')
  }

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
  if (!IPC_ALLOWLIST.has(command)) {
    throw new Error('Command not allowed by IPC policy')
  }

  return new Promise((resolve, reject) => {
    const safeArgs = Array.isArray(args) ? args.slice(0, 8) : []
    const proc = spawn(command, safeArgs, { shell: false })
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

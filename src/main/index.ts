import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BrowserWindow, Menu, Tray, app, nativeImage } from 'electron'
import type { ApprovalToken } from '../shared/actions'
import { IPC } from '../shared/ipc'
import type { AppInfo, ShortcutStatus, TelemetryPayload } from '../shared/ipc'
import { cachedBatteryHealth, refreshBatteryHealth } from './battery/report'
import { runIntent } from './command/intents'
import { registerIpcHandlers } from './ipc/handlers'
import { PreferencesStore } from './memory/store'
import { AuditLog } from './safety/audit'
import { Executor, type RegisteredAction } from './safety/executor'
import { getShortcutStatus, registerShortcut, releaseShortcuts } from './shortcut'
import { Sampler, type SampleEvent } from './telemetry/sampler'
import { readLive, readStartup, readSystem } from './telemetry/sources'

/**
 * Main process: window, tray, global shortcut, sampler and IPC wiring.
 *
 * The assistant runs unelevated, keeps its state under %APPDATA%, and performs
 * no action that did not pass through Executor (see safety/).
 */

const APP_NAME = 'Windows Assistant'
const VISIBLE_CADENCE_MS = 3000

app.setName('windows-assistant')
app.setAppUserModelId('com.local.windows-assistant')

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false
let sampler: Sampler | null = null

const log = (message: string): void => console.log(message)

function payloadFrom(event: SampleEvent): TelemetryPayload {
  return {
    snapshot: event.snapshot,
    findings: event.findings,
    cpuHistory: event.cpuHistory,
    shortcut: getShortcutStatus(),
    startupCount: event.startupCount
  }
}

function showWindow(): void {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function toggleWindow(): void {
  if (!mainWindow) return
  if (mainWindow.isVisible() && mainWindow.isFocused()) {
    mainWindow.hide()
    return
  }
  showWindow()
}

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1080,
    height: 760,
    minWidth: 760,
    minHeight: 540,
    show: false,
    backgroundColor: '#0b1120',
    title: APP_NAME,
    icon: join(app.getAppPath(), 'assets', 'icon.png'),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  window.on('ready-to-show', () => window.show())
  window.on('show', () => sampler?.start())
  window.on('hide', () => sampler?.stop())

  // Closing hides to the tray; quitting is explicit.
  window.on('close', (event) => {
    if (isQuitting) return
    event.preventDefault()
    window.hide()
  })

  window.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'Escape') {
      event.preventDefault()
      window.hide()
    }
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    void window.loadURL(devUrl)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  window.on('closed', () => {
    mainWindow = null
  })

  return window
}

function createTray(): void {
  const iconPath = join(app.getAppPath(), 'assets', 'icon.png')
  if (!existsSync(iconPath)) {
    log(`[tray] icon missing at ${iconPath}; tray disabled (run "bun run icon")`)
    return
  }
  try {
    const image = nativeImage.createFromPath(iconPath)
    if (image.isEmpty()) {
      log('[tray] icon could not be decoded; tray disabled')
      return
    }
    tray = new Tray(image)
    tray.setToolTip(APP_NAME)
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Show assistant', click: () => showWindow() },
        { label: 'Hide', click: () => mainWindow?.hide() },
        { type: 'separator' },
        {
          label: 'Quit',
          click: () => {
            isQuitting = true
            app.quit()
          }
        }
      ])
    )
    tray.on('click', () => toggleWindow())
  } catch (error) {
    log(`[tray] disabled: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function buildActions(): RegisteredAction[] {
  return [
    {
      id: 'read.startup-list',
      title: 'Read startup programs',
      description: 'Lists the programs Windows starts with your account.',
      risk: 'read',
      preview: ['Reads the startup entries Windows reports. Changes nothing.'],
      undoable: true,
      requiresAdmin: false,
      run: async () => {
        const startup = await readStartup()
        if (!startup.ok) throw new Error(startup.reason ?? 'startup list could not be read')
        return { detail: `${startup.items.length} startup entries read` }
      }
    },
    {
      id: 'demo.noop-change',
      title: 'Demo action (changes nothing)',
      description: 'Placeholder used to exercise the approval gate. It performs no system change.',
      risk: 'low',
      preview: ['Nothing is modified: this action exists only to prove the approval path is enforced.'],
      undoable: true,
      requiresAdmin: false,
      run: async () => ({
        detail: 'demo action completed; nothing on this computer was changed',
        verify: async () => true
      })
    }
  ]
}

async function bootstrap(): Promise<void> {
  const dataDir = app.getPath('userData')
  const prefs = new PreferencesStore(join(dataDir, 'preferences.json'))
  const audit = new AuditLog(join(dataDir, 'audit.jsonl'))
  const executor = new Executor(buildActions(), audit, {
    allowLowRisk: () => prefs.get().allowLowRisk
  })

  const localSampler = new Sampler({
    cadenceMs: () => VISIBLE_CADENCE_MS,
    log,
    readSystem,
    readLive,
    readStartup,
    batteryHealth: () => cachedBatteryHealth(),
    onSample: (event) => {
      mainWindow?.webContents.send(IPC.telemetryUpdate, payloadFrom(event))
    }
  })
  sampler = localSampler

  mainWindow = createWindow()
  createTray()

  const applyShortcut = (accelerator: string): ShortcutStatus => {
    const status = registerShortcut(accelerator, toggleWindow)
    log(`[shortcut] ${status.accelerator} registered=${status.registered}`)
    if (status.registered) prefs.set({ shortcut: accelerator })
    return status
  }
  applyShortcut(prefs.get().shortcut)

  const currentPayload = (): TelemetryPayload | null => {
    const last = localSampler.getLast()
    return last ? payloadFrom(last) : null
  }

  registerIpcHandlers({
    getTelemetry: currentPayload,
    listStartup: () => readStartup(),
    batteryHealth: async () => {
      const result = await refreshBatteryHealth()
      void localSampler.tick()
      const base = localSampler.getLast()?.snapshot.battery ?? null
      if (!base && result.healthPercent === null) return null
      return {
        present: base?.present ?? true,
        percent: base?.percent ?? null,
        onAc: base?.onAc ?? null,
        healthPercent: result.healthPercent,
        cycleCount: result.cycleCount
      }
    },
    runCommand: async (text) =>
      runIntent(text, {
        snapshot: localSampler.getLast()?.snapshot ?? null,
        findings: localSampler.getLast()?.findings ?? [],
        startup: localSampler.getStartup(),
        audit: await audit.read(20)
      }),
    listAudit: (limit) => audit.read(limit),
    listActions: () => executor.list(),
    attemptAction: (id: string, token?: ApprovalToken) => executor.attempt(id, token),
    getShortcut: () => getShortcutStatus(),
    setShortcut: (accelerator: string) => applyShortcut(accelerator),
    hide: () => mainWindow?.hide(),
    appInfo: (): AppInfo => ({
      name: APP_NAME,
      version: app.getVersion(),
      dataDir,
      auditPath: audit.filePath,
      cadenceVisibleMs: VISIBLE_CADENCE_MS,
      cadenceHiddenMs: 0,
      planner: 'null',
      electronVersion: process.versions.electron,
      chromeVersion: process.versions.chrome,
      nodeVersion: process.versions.node
    })
  })

  // Battery health needs powercfg (slow), so it is fetched once in the
  // background instead of on the sampling loop.
  void refreshBatteryHealth().then((result) => {
    log(
      `[battery] health ${result.healthPercent === null ? 'unavailable' : `${result.healthPercent}%`}${
        result.reason ? ` (${result.reason})` : ''
      }`
    )
    void localSampler.tick()
  })

  if (!devRendererLoaded()) {
    log('[window] loading built renderer from out/renderer')
  }
  log(`[app] ready. data dir: ${dataDir}`)
}

function devRendererLoaded(): boolean {
  return Boolean(process.env['ELECTRON_RENDERER_URL'])
}

// A second launch focuses the running assistant instead of opening a duplicate.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => showWindow())

  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }))
    contents.on('will-navigate', (event) => event.preventDefault())
  })

  app
    .whenReady()
    .then(bootstrap)
    .catch((error) => {
      console.error('[app] startup failed:', error)
    })

  // The app lives in the tray: closing the window is not quitting.
  app.on('window-all-closed', () => undefined)
  app.on('activate', () => showWindow())
  app.on('before-quit', () => {
    isQuitting = true
    sampler?.stop()
    releaseShortcuts()
    tray?.destroy()
    tray = null
  })
}

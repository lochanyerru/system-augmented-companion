import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC } from '../shared/ipc'
import type { ApprovalToken } from '../shared/actions'
import type { AssistantApi, TelemetryPayload } from '../shared/ipc'

/**
 * The entire bridge between the sandboxed UI and the main process: a fixed set
 * of named methods. No node access, no arbitrary channel names, no dynamic
 * invoke from the renderer.
 */

const api: AssistantApi = {
  getTelemetry: () => ipcRenderer.invoke(IPC.telemetryGet),
  onTelemetry: (cb) => {
    const listener = (_event: IpcRendererEvent, payload: TelemetryPayload): void => cb(payload)
    ipcRenderer.on(IPC.telemetryUpdate, listener)
    return () => {
      ipcRenderer.removeListener(IPC.telemetryUpdate, listener)
    }
  },
  listStartup: () => ipcRenderer.invoke(IPC.startupList),
  batteryHealth: () => ipcRenderer.invoke(IPC.batteryHealth),
  runCommand: (text: string) => ipcRenderer.invoke(IPC.commandRun, text),
  listAudit: (limit?: number) => ipcRenderer.invoke(IPC.auditList, limit),
  listActions: () => ipcRenderer.invoke(IPC.actionsList),
  attemptAction: (id: string, token?: ApprovalToken) => ipcRenderer.invoke(IPC.actionAttempt, id, token),
  getShortcut: () => ipcRenderer.invoke(IPC.shortcutGet),
  setShortcut: (accelerator: string) => ipcRenderer.invoke(IPC.shortcutSet, accelerator),
  hide: () => ipcRenderer.invoke(IPC.hide),
  appInfo: () => ipcRenderer.invoke(IPC.appInfo)
}

contextBridge.exposeInMainWorld('api', api)

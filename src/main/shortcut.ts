import { globalShortcut } from 'electron'
import type { ShortcutStatus } from '../shared/ipc'

/**
 * Global summon key.
 *
 * Electron's globalShortcut.register() returns false and is otherwise silent
 * when another application already owns the chord, so the result is captured
 * and shown in the UI instead of pretending the hotkey works.
 */

export const DEFAULT_ACCELERATOR = 'Control+Alt+Space'

let status: ShortcutStatus = {
  accelerator: DEFAULT_ACCELERATOR,
  registered: false,
  conflict: false,
  message: 'not registered yet'
}

let trigger: (() => void) | null = null

function describe(accelerator: string): string {
  return accelerator
    .replace(/\bControl\b/gi, 'Ctrl')
    .split('+')
    .join(' + ')
}

export function registerShortcut(accelerator: string, onTrigger: () => void): ShortcutStatus {
  trigger = onTrigger
  globalShortcut.unregisterAll()

  const registered = globalShortcut.register(accelerator, () => trigger?.())
  status = {
    accelerator,
    registered,
    conflict: !registered,
    message: registered
      ? `${describe(accelerator)} is active`
      : `Windows refused ${describe(accelerator)} because another app already uses it. Pick a different shortcut in Settings.`
  }
  return status
}

export function getShortcutStatus(): ShortcutStatus {
  return status
}

export function releaseShortcuts(): void {
  globalShortcut.unregisterAll()
}

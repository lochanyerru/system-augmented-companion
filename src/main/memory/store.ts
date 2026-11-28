import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { DEFAULT_ACCELERATOR } from '../shortcut'

/**
 * Local preferences. A small JSON file in the app's user-data directory: no
 * network, no accounts, nothing sent anywhere.
 */

export interface Preferences {
  shortcut: string
  /** Reserved for later milestones; false in v1 and surfaced read-only. */
  allowLowRisk: boolean
  createdAt: string
}

export function defaultPreferences(): Preferences {
  return {
    shortcut: DEFAULT_ACCELERATOR,
    allowLowRisk: false,
    createdAt: new Date().toISOString()
  }
}

export class PreferencesStore {
  private data: Preferences

  constructor(private readonly filePath: string) {
    this.data = this.load()
  }

  get(): Preferences {
    return this.data
  }

  set(patch: Partial<Preferences>): Preferences {
    this.data = { ...this.data, ...patch }
    this.save()
    return this.data
  }

  private load(): Preferences {
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<Preferences>
      return { ...defaultPreferences(), ...parsed, allowLowRisk: false }
    } catch {
      return defaultPreferences()
    }
  }

  private save(): void {
    try {
      mkdirSync(dirname(this.filePath), { recursive: true })
      writeFileSync(this.filePath, `${JSON.stringify(this.data, null, 2)}\n`, 'utf8')
    } catch (error) {
      console.error(`[preferences] could not save ${this.filePath}: ${String(error)}`)
    }
  }
}

import type { AssistantApi } from '../../shared/ipc'

declare global {
  interface Window {
    api?: AssistantApi
  }
}

/**
 * The renderer has no node access: this bridge is the whole capability surface.
 * It is optional so the same UI can be opened in a plain browser for layout
 * checks, where it reports "bridge unavailable" instead of crashing.
 */
export function bridge(): AssistantApi | null {
  return window.api ?? null
}

export function requireBridge(): AssistantApi {
  const api = window.api
  if (!api) throw new Error('preload bridge unavailable')
  return api
}

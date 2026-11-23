const KEY = 'importFailures'

export interface ImportFailureEvent {
  at: string
  code: string
}

export function getImportFailures(): ImportFailureEvent[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function recordImportFailure(code: string): void {
  const events = getImportFailures()
  events.push({ at: new Date().toISOString(), code })
  localStorage.setItem(KEY, JSON.stringify(events))
}

export function importFailureCount(): number {
  return getImportFailures().length
}

// Relevable en console : window.importMetrics.count()
declare global {
  interface Window {
    importMetrics?: { count: () => number; events: () => ImportFailureEvent[] }
  }
}
if (typeof window !== 'undefined') {
  window.importMetrics = { count: importFailureCount, events: getImportFailures }
}

const FIRST_DUEL_KEY = 'firstDuelEvents'

export interface FirstDuelEvent {
  at: string
  sessionId: string
}

export function getFirstDuels(): FirstDuelEvent[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(FIRST_DUEL_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// Une seule fois par session de classement.
export function recordFirstDuel(sessionId: string): void {
  const events = getFirstDuels()
  if (events.some((e) => e.sessionId === sessionId)) return
  events.push({ at: new Date().toISOString(), sessionId })
  try {
    localStorage.setItem(FIRST_DUEL_KEY, JSON.stringify(events))
  } catch {
    // ignoré
  }
}

declare global {
  interface Window {
    duelMetrics?: { count: () => number; events: () => FirstDuelEvent[] }
  }
}
if (typeof window !== 'undefined') {
  window.duelMetrics = { count: () => getFirstDuels().length, events: getFirstDuels }
}

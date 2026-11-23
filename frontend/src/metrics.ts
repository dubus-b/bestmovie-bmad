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

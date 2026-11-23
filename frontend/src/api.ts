import type { Film, Kind } from './films'

export interface ImportResult {
  kind: Kind
  films: Film[]
}

export class ImportError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

async function handle(resp: Response): Promise<ImportResult> {
  let body: any = null
  try {
    body = await resp.json()
  } catch {
    /* corps non JSON */
  }
  if (!resp.ok || !body || body.error) {
    throw new ImportError(
      body?.error?.code ?? 'server',
      body?.error?.message ?? "L'import a échoué. Réessaie ou utilise un fichier CSV.",
    )
  }
  return body as ImportResult
}

async function send(path: string, init: RequestInit): Promise<ImportResult> {
  try {
    return await handle(await fetch(path, init))
  } catch (e) {
    if (e instanceof ImportError) throw e
    throw new ImportError('network', 'Le serveur est injoignable. Réessaie.')
  }
}

export function importCsv(file: File): Promise<ImportResult> {
  const form = new FormData()
  form.append('file', file)
  return send('/api/import/csv', { method: 'POST', body: form })
}

export function importUrl(url: string): Promise<ImportResult> {
  return send('/api/import/url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
}

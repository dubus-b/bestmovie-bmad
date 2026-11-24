import type { Film } from './films'

export const WIDTH = 1080
export const HEIGHT = 1920
const MAX_ROWS = 10

export interface Entry {
  rank: number
  film: Film
}

// Top : les ⌈n/2⌉ premiers (au plus 10) ; flop : les ⌊n/2⌋ derniers (au plus 10),
// du meilleur au pire, le dernier film du classement en bas.
export function splitTopFlop(films: Film[], order: number[]): { top: Entry[]; flop: Entry[] } {
  const n = order.length
  const topCount = Math.min(MAX_ROWS, Math.ceil(n / 2))
  const flopCount = Math.min(MAX_ROWS, Math.floor(n / 2))
  const entry = (i: number): Entry => ({ rank: i + 1, film: films[order[i]] })
  const top = Array.from({ length: topCount }, (_, i) => entry(i))
  const flop = Array.from({ length: flopCount }, (_, i) => entry(n - flopCount + i))
  return { top, flop }
}

export function importDuration(importedAt: number | null | undefined, now: number): number | null {
  return typeof importedAt === 'number' && Number.isFinite(importedAt) ? Math.max(0, now - importedAt) : null
}

function loadPoster(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(() => resolve(null), 10000)
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(null)
    }
    img.src = url
  })
}

function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1)
  return `${t}…`
}

async function draw(title: string, entries: Entry[]): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')
  const posters = await Promise.all(entries.map((e) => loadPoster(e.film.poster)))

  ctx.fillStyle = '#111827'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 110px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(title, WIDTH / 2, 230)

  const top = 400
  const rowH = 145
  const posterH = 130
  const posterW = 88
  entries.forEach((e, i) => {
    const y = top + i * rowH
    const cy = y + rowH / 2
    ctx.textAlign = 'right'
    ctx.fillStyle = '#fbbf24'
    ctx.font = 'bold 64px sans-serif'
    ctx.fillText(String(e.rank), 190, cy)
    const px = 230
    const py = cy - posterH / 2
    const img = posters[i]
    if (img) {
      ctx.drawImage(img, px, py, posterW, posterH)
    } else {
      ctx.fillStyle = '#374151'
      ctx.fillRect(px, py, posterW, posterH)
      ctx.fillStyle = '#9ca3af'
      ctx.textAlign = 'center'
      ctx.font = '48px sans-serif'
      ctx.fillText('🎬', px + posterW / 2, cy)
    }
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'left'
    ctx.font = '48px sans-serif'
    const label = e.film.year ? `${e.film.title} (${e.film.year})` : e.film.title
    ctx.fillText(fit(ctx, label, WIDTH - 360 - 60), 350, cy)
  })

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export impossible'))), 'image/png')
    } catch (e) {
      // canvas « taché » par une affiche sans CORS : on ne devrait pas arriver ici
      reject(e)
    }
  })
}

export async function renderImages(films: Film[], order: number[]): Promise<{ top: Blob; flop: Blob }> {
  const { top, flop } = splitTopFlop(films, order)
  try {
    return { top: await draw('Mon top', top), flop: await draw('Mon flop', flop) }
  } catch {
    // affiches inutilisables : on redessine avec les cadres par défaut
    const bare = (es: Entry[]) => es.map((e) => ({ ...e, film: { ...e.film, poster: null } }))
    return { top: await draw('Mon top', bare(top)), flop: await draw('Mon flop', bare(flop)) }
  }
}

export function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

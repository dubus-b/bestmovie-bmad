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

  // Palette Octo Code (cf. index.css)
  const C = { bg: '#0d1117', surface: '#161b22', surface2: '#1c2128', border: '#30363d', text: '#e6edf3', muted: '#8b949e', accent: '#f78166' }
  const FONT = "Inter, system-ui, sans-serif"
  try {
    await Promise.all([document.fonts.load(`600 48px Inter`), document.fonts.load(`500 48px Inter`)])
  } catch {
    // police indisponible : repli sur system-ui
  }

  ctx.fillStyle = C.bg
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.fillStyle = C.text
  ctx.textBaseline = 'middle'
  ctx.font = `600 110px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(title, WIDTH / 2, 230)
  ctx.fillStyle = C.border
  ctx.fillRect(60, 320, WIDTH - 120, 2)

  const top = 400
  const rowH = 145
  const posterH = 130
  const posterW = 88
  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
  }
  entries.forEach((e, i) => {
    const y = top + i * rowH
    const cy = y + rowH / 2
    // carte de ligne
    roundRect(60, y + 2, WIDTH - 120, rowH - 12, 12)
    ctx.fillStyle = C.surface
    ctx.fill()
    ctx.strokeStyle = C.border
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.textAlign = 'right'
    ctx.fillStyle = C.accent
    ctx.font = `600 64px ${FONT}`
    ctx.fillText(String(e.rank), 190, cy)
    const px = 230
    const py = cy - posterH / 2 - 3
    const img = posters[i]
    ctx.save()
    roundRect(px, py, posterW, posterH, 8)
    ctx.clip()
    if (img) {
      ctx.drawImage(img, px, py, posterW, posterH)
    } else {
      ctx.fillStyle = C.surface2
      ctx.fillRect(px, py, posterW, posterH)
      ctx.fillStyle = C.muted
      ctx.textAlign = 'center'
      ctx.font = `48px ${FONT}`
      ctx.fillText('🎬', px + posterW / 2, cy - 3)
    }
    ctx.restore()
    ctx.fillStyle = C.text
    ctx.textAlign = 'left'
    ctx.font = `500 48px ${FONT}`
    const label = e.film.year ? `${e.film.title} (${e.film.year})` : e.film.title
    ctx.fillText(fit(ctx, label, WIDTH - 360 - 60), 350, cy - 3)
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

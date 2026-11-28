import type { Film } from './films'
import { minBudget } from './ranking/budget'
import { gameOf, step, worstCaseDuels } from './ranking/mergeSort'

const KEY = 'rankingSession'

export type Phase = 'setup' | 'duels' | 'ranking'

export interface Session {
  id: string
  films: Film[]
  /** Graine de l'ordre de départ : avec le journal, elle suffit à rejouer la partie. */
  seed: number
  /** Nombre de duels après lequel on s'arrête (curseur). */
  chosen: number
  /** Gagnant (indice du film) de chaque duel joué, dans l'ordre. */
  journal: number[]
  phase: Phase
  manualOrder: number[] | null
  moves: number[][]
  importedAt?: number | null
}

export function newSessionId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function newSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff)
}

export function maxDuels(session: Pick<Session, 'films'>): number {
  return worstCaseDuels(session.films.length)
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session))
  } catch {
    // stockage plein ou indisponible : la session reste en mémoire
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignoré
  }
}

function isPermutation(order: unknown, n: number): order is number[] {
  return (
    Array.isArray(order) &&
    order.length === n &&
    new Set(order).size === n &&
    order.every((i) => Number.isInteger(i) && i >= 0 && i < n)
  )
}

/** Vrai si la partie enregistrée est cohérente : formes, bornes, et journal rejouable. */
export function isSession(s: any): s is Session {
  if (!s || typeof s !== 'object' || typeof s.id !== 'string') return false
  if (!Array.isArray(s.films) || s.films.length < 2) return false
  if (!s.films.every((f: any) => f && typeof f.title === 'string')) return false
  const n = s.films.length
  if (!['setup', 'duels', 'ranking'].includes(s.phase)) return false
  if (!Number.isInteger(s.seed)) return false
  const max = worstCaseDuels(n)
  if (!Number.isInteger(s.chosen) || s.chosen < minBudget(max) || s.chosen > max) return false
  if (!Array.isArray(s.journal) || s.journal.length > max) return false
  if (!s.journal.every((i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < n)) return false
  let complete: boolean
  try {
    complete = step(gameOf(n, s.seed, s.journal)).done
  } catch {
    return false // journal incohérent
  }
  if (s.phase === 'setup' && s.journal.length > 0) return false
  if (s.manualOrder !== null && (!complete || !isPermutation(s.manualOrder, n))) return false
  if (!Array.isArray(s.moves) || !s.moves.every((m: unknown) => isPermutation(m, n))) return false
  if (s.importedAt !== undefined && s.importedAt !== null && !Number.isFinite(s.importedAt)) return false
  return true
}

/** `discarded` : une partie était enregistrée mais illisible ; elle a été effacée. */
export function loadSession(): { session: Session | null; discarded: boolean } {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return { session: null, discarded: false }
    const parsed = JSON.parse(raw)
    if (isSession(parsed)) return { session: parsed, discarded: false }
  } catch {
    // contenu illisible
  }
  clearSession()
  return { session: null, discarded: true }
}

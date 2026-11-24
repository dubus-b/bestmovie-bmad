import { budgetFor, type Duel } from './duel'
import type { Film } from './films'

const KEY = 'rankingSession'

export type Phase = 'setup' | 'duels' | 'ranking'

export interface Session {
  id: string
  films: Film[]
  budget: number
  chosen: number
  duels: Duel[]
  phase: Phase
  manualOrder: number[] | null
  moves: number[][]
  importedAt?: number | null
}

export function newSessionId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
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

function isSession(s: any): s is Session {
  if (!s || typeof s !== 'object' || typeof s.id !== 'string') return false
  if (!Array.isArray(s.films) || s.films.length < 2) return false
  if (!s.films.every((f: any) => f && typeof f.title === 'string')) return false
  const n = s.films.length
  if (!['setup', 'duels', 'ranking'].includes(s.phase)) return false
  if (!Number.isInteger(s.budget) || s.budget < 1 || s.budget > budgetFor(s.films.length)) return false
  if (!Number.isInteger(s.chosen) || s.chosen < 1 || s.chosen > s.budget) return false
  if (!Array.isArray(s.duels) || s.duels.length > s.chosen) return false
  const validIdx = (i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < n
  if (!s.duels.every((d: any) => d && validIdx(d.a) && validIdx(d.b) && d.a !== d.b && (d.winner === d.a || d.winner === d.b)))
    return false
  if (s.manualOrder !== null && !isPermutation(s.manualOrder, n)) return false
  if (!Array.isArray(s.moves) || !s.moves.every((m: unknown) => isPermutation(m, n))) return false
  if (s.importedAt !== undefined && s.importedAt !== null && !Number.isFinite(s.importedAt)) return false
  return true
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return null
    const parsed = JSON.parse(raw)
    if (isSession(parsed)) return parsed
  } catch {
    // contenu illisible
  }
  clearSession()
  return null
}

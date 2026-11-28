/**
 * Tri fusion interactif, déterministe (porté de l'implémentation « Face-à-face »).
 *
 * L'état d'une partie = l'ordre de départ mélangé (graine) + le journal des réponses (le film
 * choisi à chaque duel). Tout le reste se recalcule en rejouant le tri sur le journal :
 * reprendre = rejouer, annuler = rejouer sans la dernière réponse. Les films sont leurs indices.
 */

export type Id = number

export interface Game {
  /** Films dans l'ordre mélangé initial (fixé par la graine). */
  readonly ids: readonly Id[]
  readonly seed: number
  /** Gagnant de chaque duel, dans l'ordre où ils ont été posés. */
  readonly journal: readonly Id[]
}

export type Step =
  | { done: false; pair: readonly [Id, Id]; answered: number }
  | { done: true; ranking: readonly Id[]; answered: number }

/** PRNG mulberry32 : petit, rapide, reproductible. */
export function prng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const out = items.slice()
  const rnd = prng(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Partie neuve pour `count` films (indices 0..count-1), rejouable depuis `seed`. */
export function newGame(count: number, seed: number): Game {
  const ids = shuffle(Array.from({ length: count }, (_, i) => i), seed)
  return { ids, seed, journal: [] }
}

/** Reconstruit la partie d'une session enregistrée. */
export function gameOf(count: number, seed: number, journal: readonly Id[]): Game {
  return { ...newGame(count, seed), journal }
}

/** Nombre maximal de duels du tri fusion pour n films (pire cas exact). */
export function worstCaseDuels(n: number): number {
  if (n < 2) return 0
  const h = Math.floor(n / 2)
  return worstCaseDuels(h) + worstCaseDuels(n - h) + n - 1
}

class Pending {
  readonly a: Id
  readonly b: Id
  constructor(a: Id, b: Id) {
    this.a = a
    this.b = b
  }
}

const pairKey = (a: Id, b: Id) => (a < b ? `${a}-${b}` : `${b}-${a}`)

export interface Duel {
  winner: Id
  loser: Id
}

/** Calcule l'état courant en rejouant le journal. Lève une erreur si le journal est incohérent. */
export function step(game: Game): Step {
  return run(game).step
}

/** Les duels déjà tranchés (sert au classement provisoire). */
export function decidedDuels(game: Game): Duel[] {
  return run(game).decided
}

function run(game: Game): { step: Step; decided: Duel[] } {
  const memo = new Map<string, Id>() // paires déjà tranchées : jamais reposées
  const decided: Duel[] = []
  let cursor = 0

  // true si a est préféré à b
  const prefers = (a: Id, b: Id): boolean => {
    const known = memo.get(pairKey(a, b))
    if (known !== undefined) return known === a
    if (cursor >= game.journal.length) throw new Pending(a, b)
    const winner = game.journal[cursor++]
    if (winner !== a && winner !== b) throw new Error('Journal incohérent : réponse hors duel')
    memo.set(pairKey(a, b), winner)
    decided.push({ winner, loser: winner === a ? b : a })
    return winner === a
  }

  const sort = (xs: readonly Id[]): Id[] => {
    if (xs.length < 2) return xs.slice()
    const mid = xs.length >> 1
    const left = sort(xs.slice(0, mid))
    const right = sort(xs.slice(mid))
    const out: Id[] = []
    let i = 0
    let j = 0
    while (i < left.length && j < right.length) {
      out.push(prefers(left[i], right[j]) ? left[i++] : right[j++])
    }
    while (i < left.length) out.push(left[i++])
    while (j < right.length) out.push(right[j++])
    return out
  }

  try {
    const ranking = sort(game.ids)
    if (cursor !== game.journal.length) throw new Error('Journal incohérent : réponses en trop')
    return { step: { done: true, ranking, answered: game.journal.length }, decided }
  } catch (e) {
    if (!(e instanceof Pending)) throw e
    const answered = game.journal.length
    // L'ordre gauche/droite est tiré de la graine et du rang du duel : stable à la reprise.
    const swap = prng((game.seed ^ Math.imul(answered + 1, 0x9e3779b1)) >>> 0)() < 0.5
    return {
      step: { done: false, pair: swap ? [e.b, e.a] : [e.a, e.b], answered },
      decided,
    }
  }
}

export function answer(game: Game, winner: Id): Game {
  const s = step(game)
  if (s.done) throw new Error('Partie terminée')
  if (winner !== s.pair[0] && winner !== s.pair[1]) throw new Error('Le gagnant doit faire partie du duel')
  return { ...game, journal: [...game.journal, winner] }
}

export function undo(game: Game): Game {
  return game.journal.length === 0 ? game : { ...game, journal: game.journal.slice(0, -1) }
}

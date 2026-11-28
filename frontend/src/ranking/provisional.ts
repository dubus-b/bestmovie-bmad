import { decidedDuels, type Game, type Id } from './mergeSort'

export interface LigneProvisoire {
  id: Id
  /** Meilleur rang encore possible sur l'ensemble des films de la partie. */
  min: number
  /** Plus mauvais rang encore possible. */
  max: number
}

export interface Provisoire {
  /** Films déjà comparés, du mieux classé au moins bien classé. */
  lignes: LigneProvisoire[]
  /** Films qui n'ont encore été dans aucun duel. */
  nonComparés: Id[]
}

/**
 * Classement provisoire : l'ordre établi par les duels déjà joués, complété par transitivité
 * (A bat B et B bat C ⇒ A devant C). Un film a au mieux autant de rangs devant lui que de films
 * qui le battent, et au pire autant de rangs derrière lui que de films qu'il bat : la fourchette
 * est calculée sur les n films de la partie. Quand tout est tranché, chaque fourchette se réduit à un rang.
 */
export function provisoire(game: Game): Provisoire {
  const n = game.ids.length
  const duels = decidedDuels(game)
  const dessous = new Map<Id, Id[]>() // vainqueur → perdants directs
  const dessus = new Map<Id, Id[]>() // perdant → vainqueurs directs
  const push = (m: Map<Id, Id[]>, k: Id, v: Id) => {
    const l = m.get(k)
    if (l) l.push(v)
    else m.set(k, [v])
  }
  for (const d of duels) {
    push(dessous, d.winner, d.loser)
    push(dessus, d.loser, d.winner)
  }

  const atteints = (depart: Id, voisins: Map<Id, Id[]>): number => {
    const vus = new Set<Id>()
    const pile = [depart]
    while (pile.length) {
      for (const v of voisins.get(pile.pop()!) ?? []) {
        if (!vus.has(v)) {
          vus.add(v)
          pile.push(v)
        }
      }
    }
    return vus.size
  }

  const comparés = game.ids.filter((id) => dessous.has(id) || dessus.has(id))
  const lignes = comparés.map((id) => {
    const bat = atteints(id, dessous)
    const battu = atteints(id, dessus)
    return { id, min: battu + 1, max: n - bat, score: bat - battu }
  })
  lignes.sort((a, b) => b.score - a.score || a.min - b.min || a.id - b.id)
  const nonComparés = game.ids.filter((id) => !dessous.has(id) && !dessus.has(id))
  return { lignes: lignes.map(({ id, min, max }) => ({ id, min, max })), nonComparés }
}

/** Nombre de films du top et du flop, comme dans l'export en images. */
export function topFlopCounts(n: number): { top: number; flop: number } {
  return { top: Math.min(10, Math.ceil(n / 2)), flop: Math.min(10, Math.floor(n / 2)) }
}

/** Film dont le rang est certain, par rang (1 = premier). */
function fixedRanks(p: Provisoire): Map<number, Id> {
  const fixed = new Map<number, Id>()
  for (const l of p.lignes) if (l.min === l.max) fixed.set(l.min, l.id)
  return fixed
}

/** Vrai quand chaque rang du top et du flop est tenu par un film qui n'a plus qu'un seul rang possible. */
export function topFlopReady(game: Game): boolean {
  const n = game.ids.length
  if (n < 2) return false
  const fixed = fixedRanks(provisoire(game))
  const { top, flop } = topFlopCounts(n)
  for (let r = 1; r <= top; r++) if (!fixed.has(r)) return false
  for (let r = n - flop + 1; r <= n; r++) if (!fixed.has(r)) return false
  return true
}

/** Ordre complet pour l'export : rangs certains à leur place, les autres films au milieu. */
export function orderForExport(game: Game): Id[] {
  const n = game.ids.length
  const fixed = fixedRanks(provisoire(game))
  const used = new Set(fixed.values())
  const rest = game.ids.filter((id) => !used.has(id))
  const order: Id[] = []
  for (let r = 1; r <= n; r++) order.push(fixed.get(r) ?? rest.shift()!)
  return order
}

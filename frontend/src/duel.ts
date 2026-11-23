export const MAX_DUELS = 100
export const MIN_SLIDER = 5
const START_RATING = 1000
const K = 32

export interface Duel {
  a: number
  b: number
  winner: number
}

export interface DuelState {
  count: number
  chosen: number
  duels: Duel[]
}

export function budgetFor(n: number): number {
  if (n < 2) return 0
  return Math.min(MAX_DUELS, Math.max(1, Math.ceil(n * Math.log2(n) - n)))
}

export function minBudget(budget: number): number {
  return Math.min(MIN_SLIDER, budget)
}

function ratingsAndStats(count: number, duels: Duel[]) {
  const rating = new Array<number>(count).fill(START_RATING)
  const wins = new Array<number>(count).fill(0)
  const plays = new Array<number>(count).fill(0)
  for (const { a, b, winner } of duels) {
    const loser = winner === a ? b : a
    const expected = 1 / (1 + 10 ** ((rating[loser] - rating[winner]) / 400))
    rating[winner] += K * (1 - expected)
    rating[loser] -= K * (1 - expected)
    wins[winner]++
    plays[a]++
    plays[b]++
  }
  return { rating, wins, plays }
}

// Prochain duel : les films les moins joués, les notes les plus proches,
// sans répéter un duel déjà joué tant qu'il reste une autre paire.
export function nextPair(state: DuelState): [number, number] | null {
  const { count, chosen, duels } = state
  if (count < 2 || duels.length >= chosen) return null
  const { rating, plays } = ratingsAndStats(count, duels)
  const played = new Set(duels.map((d) => (d.a < d.b ? `${d.a}-${d.b}` : `${d.b}-${d.a}`)))
  let best: [number, number] | null = null
  let bestKey: [number, number, number] | null = null
  let bestFresh = false
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      const fresh = !played.has(`${i}-${j}`)
      if (bestFresh && !fresh) continue
      const key: [number, number, number] = [
        plays[i] + plays[j],
        Math.abs(rating[i] - rating[j]),
        0,
      ]
      const better =
        best === null ||
        (fresh && !bestFresh) ||
        key[0] < bestKey![0] ||
        (key[0] === bestKey![0] && key[1] < bestKey![1])
      if (better) {
        best = [i, j]
        bestKey = key
        bestFresh = fresh
      }
    }
  }
  return best
}

// Classement : indices des films, du mieux classé au moins bien classé.
export function ranking(state: Pick<DuelState, 'count' | 'duels'>): number[] {
  const { rating, wins } = ratingsAndStats(state.count, state.duels)
  return Array.from({ length: state.count }, (_, i) => i).sort(
    (x, y) => rating[y] - rating[x] || wins[y] - wins[x] || x - y,
  )
}

export function moveFilm(order: number[], from: number, to: number): number[] {
  if (from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) return order
  const next = order.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

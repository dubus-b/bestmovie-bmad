import { describe, expect, it } from 'vitest'
import { budgetFor, minBudget, moveFilm, nextPair, ranking, type Duel } from './duel'

function play(count: number, chosen: number, pick: (a: number, b: number) => number): Duel[] {
  const duels: Duel[] = []
  for (;;) {
    const pair = nextPair({ count, chosen, duels })
    if (!pair) return duels
    duels.push({ a: pair[0], b: pair[1], winner: pick(pair[0], pair[1]) })
  }
}

describe('budget', () => {
  it('20 films : environ 67 duels', () => expect(budgetFor(20)).toBe(67))
  it('200 films : pas de plafond', () => expect(budgetFor(200)).toBe(Math.ceil(200 * Math.log2(200) - 200)))
  it('2 films : 1 duel, curseur fixé', () => {
    expect(budgetFor(2)).toBe(1)
    expect(minBudget(1)).toBe(1)
  })
  it('moins de 2 films : pas de duels', () => {
    expect(budgetFor(1)).toBe(0)
    expect(budgetFor(0)).toBe(0)
    expect(nextPair({ count: 1, chosen: 1, duels: [] })).toBeNull()
  })
  it('minimum du curseur', () => {
    expect(minBudget(67)).toBe(5)
    expect(minBudget(3)).toBe(3)
  })
})

describe('duels', () => {
  it('joue exactement le nombre de duels choisi', () => {
    expect(play(20, 12, (a) => a)).toHaveLength(12)
  })
  it('ne répète pas un duel tant qu\'il reste une autre paire', () => {
    const duels = play(6, 15, (a) => a)
    const keys = new Set(duels.map((d) => [d.a, d.b].sort().join('-')))
    expect(keys.size).toBe(15)
  })
  it('le gagnant monte, annulation = retirer le dernier duel', () => {
    const duels = play(4, 3, (a, b) => Math.min(a, b))
    expect(ranking({ count: 4, duels })[0]).toBe(0)
    const before = ranking({ count: 4, duels: duels.slice(0, -1) })
    expect(before).toHaveLength(4)
  })
  it('sans duel : ordre de départ', () => {
    expect(ranking({ count: 4, duels: [] })).toEqual([0, 1, 2, 3])
  })
  it('classement toujours une permutation (aléatoire)', () => {
    let seed = 42
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let run = 0; run < 200; run++) {
      const count = 2 + Math.floor(rnd() * 40)
      const budget = budgetFor(count)
      const chosen = 1 + Math.floor(rnd() * budget)
      const duels = play(count, chosen, (a, b) => (rnd() < 0.5 ? a : b))
      const stop = Math.floor(rnd() * (duels.length + 1))
      const order = ranking({ count, duels: duels.slice(0, stop) })
      expect([...order].sort((x, y) => x - y)).toEqual(Array.from({ length: count }, (_, i) => i))
    }
  })
  it('déplacement garde chaque film une fois', () => {
    expect(moveFilm([0, 1, 2, 3], 0, 2)).toEqual([1, 2, 0, 3])
    expect(moveFilm([0, 1, 2, 3], 3, 0)).toEqual([3, 0, 1, 2])
  })
})

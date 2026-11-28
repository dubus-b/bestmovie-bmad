import { describe, expect, it } from 'vitest'
import { answer, newGame, shuffle, step, undo, worstCaseDuels, type Game, type Id } from './mergeSort'

/** Oracle : répond selon un ordre connu (le plus petit rang gagne). */
function oracleFor(order: readonly Id[]) {
  const rank = new Map(order.map((id, i) => [id, i]))
  return (a: Id, b: Id) => (rank.get(a)! < rank.get(b)! ? a : b)
}

function play(game: Game, oracle: (a: Id, b: Id) => Id) {
  const asked: [Id, Id][] = []
  for (;;) {
    const s = step(game)
    if (s.done) return { game, ranking: s.ranking, asked }
    asked.push([s.pair[0], s.pair[1]])
    game = answer(game, oracle(s.pair[0], s.pair[1]))
  }
}

const mkIds = (n: number) => Array.from({ length: n }, (_, i) => i)

describe('tri fusion interactif', () => {
  for (const n of [0, 1, 2, 3, 4, 7, 16, 20, 50, 200]) {
    it(`classe exactement l'ordre de l'oracle (n=${n})`, () => {
      const truth = shuffle(mkIds(n), 1234 + n)
      const { ranking, asked } = play(newGame(n, 42), oracleFor(truth))
      expect(ranking).toEqual(truth)
      expect(asked.length).toBeLessThanOrEqual(worstCaseDuels(n))
    })
  }

  it('20 films : au plus 69 duels, quelle que soit la graine', () => {
    expect(worstCaseDuels(20)).toBe(69)
    for (const seed of [1, 2, 3, 99, 12345]) {
      const truth = shuffle(mkIds(20), seed + 7)
      expect(play(newGame(20, seed), oracleFor(truth)).asked.length).toBeLessThanOrEqual(69)
    }
  })

  it('ne pose jamais deux fois la même question', () => {
    const { asked } = play(newGame(100, 7), oracleFor(shuffle(mkIds(100), 99)))
    const keys = asked.map(([a, b]) => [a, b].sort((x, y) => x - y).join('|'))
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('annuler redonne exactement l\'état précédent, et rejouer le journal donne le même duel', () => {
    const oracle = oracleFor(shuffle(mkIds(30), 5))
    let g = newGame(30, 11)
    const states = [step(g)]
    for (let i = 0; i < 40; i++) {
      const s = step(g)
      if (s.done) break
      g = answer(g, oracle(s.pair[0], s.pair[1]))
      states.push(step(g))
    }
    for (let k = states.length - 1; k > 0; k--) {
      g = undo(g)
      expect(step(g)).toEqual(states[k - 1])
    }
    expect(undo(g)).toBe(g)
    const replayed = { ...newGame(30, 11), journal: [] as Id[] }
    expect(step(replayed)).toEqual(states[0])
  })

  it('refuse un gagnant hors du duel et un journal incohérent', () => {
    const g = newGame(5, 3)
    const s = step(g)
    if (s.done) throw new Error('inattendu')
    expect(() => answer(g, 99)).toThrow()
    expect(() => step({ ...g, journal: [99] })).toThrow(/incohérent/)
    const done = play(g, oracleFor(mkIds(5))).game
    expect(() => step({ ...done, journal: [...done.journal, 0] })).toThrow(/incohérent/)
  })
})

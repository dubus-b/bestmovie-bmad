import { describe, expect, it } from 'vitest'
import { answer, newGame, shuffle, step, type Game, type Id } from './mergeSort'
import { orderForExport, provisoire, topFlopCounts, topFlopReady } from './provisional'

const mkIds = (n: number) => Array.from({ length: n }, (_, i) => i)
const oracleFor = (order: readonly Id[]) => {
  const rank = new Map(order.map((id, i) => [id, i]))
  return (a: Id, b: Id) => (rank.get(a)! < rank.get(b)! ? a : b)
}

function playN(n: number, seed: number, duels: number, truth: Id[]): Game {
  const oracle = oracleFor(truth)
  let g = newGame(n, seed)
  for (let i = 0; i < duels; i++) {
    const s = step(g)
    if (s.done) break
    g = answer(g, oracle(s.pair[0], s.pair[1]))
  }
  return g
}

describe('classement provisoire', () => {
  it('au début, aucun film comparé', () => {
    const p = provisoire(newGame(20, 1))
    expect(p.lignes).toEqual([])
    expect(p.nonComparés).toHaveLength(20)
  })

  it('après une réponse, exactement deux films comparés, avec des fourchettes sur 20 films', () => {
    const g = playN(20, 1, 1, shuffle(mkIds(20), 2))
    const p = provisoire(g)
    expect(p.lignes).toHaveLength(2)
    expect(p.nonComparés).toHaveLength(18)
    expect(p.lignes[0]).toMatchObject({ min: 1, max: 19 })
    expect(p.lignes[1]).toMatchObject({ min: 2, max: 20 })
  })

  it('une fois tout tranché, chaque fourchette est un rang et suit l\'ordre de l\'oracle', () => {
    const truth = shuffle(mkIds(20), 8)
    const p = provisoire(playN(20, 4, 1000, truth))
    expect(p.nonComparés).toEqual([])
    expect(p.lignes.map((l) => l.id)).toEqual(truth)
    p.lignes.forEach((l, i) => expect(l).toMatchObject({ min: i + 1, max: i + 1 }))
  })

  it('transitivité : A bat B et B bat C place A devant C', () => {
    const truth = [0, 1, 2]
    const p = provisoire(playN(3, 9, 1000, truth))
    expect(p.lignes.map((l) => l.id)).toEqual(truth)
  })
})

describe('top et flop déterminés', () => {
  it('pas déterminés au début ni à mi-parcours, déterminés quand tout est tranché', () => {
    const truth = shuffle(mkIds(20), 8)
    expect(topFlopReady(newGame(20, 4))).toBe(false)
    expect(topFlopReady(playN(20, 4, 10, truth))).toBe(false)
    const full = playN(20, 4, 1000, truth)
    expect(topFlopReady(full)).toBe(true)
    expect(orderForExport(full)).toEqual(truth)
  })

  it('l\'ordre d\'export contient chaque film une fois, même partiel', () => {
    const g = playN(20, 4, 25, shuffle(mkIds(20), 8))
    expect([...orderForExport(g)].sort((a, b) => a - b)).toEqual(mkIds(20))
  })

  it('tailles du top et du flop comme l\'export en images', () => {
    expect(topFlopCounts(20)).toEqual({ top: 10, flop: 10 })
    expect(topFlopCounts(5)).toEqual({ top: 3, flop: 2 })
    expect(topFlopCounts(60)).toEqual({ top: 10, flop: 10 })
  })
})

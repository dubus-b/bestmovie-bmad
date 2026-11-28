import { beforeEach, describe, expect, it } from 'vitest'
import { importDuration, splitTopFlop } from './exportImages'
import { getExports, recordExport } from './metrics'
import { moveFilm } from './ranking/budget'
import { answer, newGame, step } from './ranking/mergeSort'
import type { Film } from './films'

const films = (n: number): Film[] =>
  Array.from({ length: n }, (_, i) => ({ title: `F${i}`, year: 2000 + i, poster: null }))
const identity = (n: number) => Array.from({ length: n }, (_, i) => i)
const titles = (es: { film: Film }[]) => es.map((e) => e.film.title)

describe('splitTopFlop', () => {
  it('20 films : top 10 et flop 10, dernier en bas', () => {
    const { top, flop } = splitTopFlop(films(20), identity(20))
    expect(top.map((e) => e.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(flop.map((e) => e.rank)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
    expect(flop[flop.length - 1].film.title).toBe('F19')
  })

  it('50 films : au plus 10 de chaque', () => {
    const { top, flop } = splitTopFlop(films(50), identity(50))
    expect(top).toHaveLength(10)
    expect(flop.map((e) => e.rank)[0]).toBe(41)
    expect(flop[9].rank).toBe(50)
  })

  it('3 films : top 2, flop 1', () => {
    const { top, flop } = splitTopFlop(films(3), identity(3))
    expect(titles(top)).toEqual(['F0', 'F1'])
    expect(titles(flop)).toEqual(['F2'])
  })

  it('2 films : un de chaque, sans doublon', () => {
    const { top, flop } = splitTopFlop(films(2), identity(2))
    expect(titles(top)).toEqual(['F0'])
    expect(titles(flop)).toEqual(['F1'])
  })

  it('aucun film commun entre top et flop', () => {
    for (const n of [2, 3, 7, 10, 19, 21, 40]) {
      const { top, flop } = splitTopFlop(films(n), identity(n))
      const all = [...titles(top), ...titles(flop)]
      expect(new Set(all).size).toBe(all.length)
    }
  })

  it("suit l'ordre corrigé à la main", () => {
    const order = moveFilm(identity(20), 19, 0)
    const { top, flop } = splitTopFlop(films(20), order)
    expect(top[0].film.title).toBe('F19')
    expect(flop[flop.length - 1].film.title).toBe('F18')
  })

  it('classement par fusion : suit l\'ordre rendu par le tri', () => {
    let g = newGame(4, 5)
    for (;;) {
      const s = step(g)
      if (s.done) {
        const { top } = splitTopFlop(films(4), [...s.ranking])
        expect(top[0].film.title).toBe(`F${s.ranking[0]}`)
        return
      }
      g = answer(g, Math.max(s.pair[0], s.pair[1])) // le plus grand indice gagne
    }
  })
})

describe('mesure', () => {
  beforeEach(() => localStorage.clear())

  it('durée import → export', () => {
    expect(importDuration(1000, 4000)).toBe(3000)
  })

  it("session sans date d'import : durée vide", () => {
    expect(importDuration(undefined, 4000)).toBeNull()
    expect(importDuration(null, 4000)).toBeNull()
  })

  it("enregistre l'événement export", () => {
    recordExport('s1', 3000, 20)
    recordExport('s2', null, 3)
    const events = getExports()
    expect(events).toHaveLength(2)
    expect(events[0]).toMatchObject({ sessionId: 's1', durationMs: 3000, filmCount: 20 })
    expect(events[1].durationMs).toBeNull()
  })
})

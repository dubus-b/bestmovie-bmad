import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { getExports, getFirstDuels } from './metrics'
import { newGame, answer, step, worstCaseDuels, type Id } from './ranking/mergeSort'
import { loadSession, saveSession, type Session } from './session'

const films = Array.from({ length: 20 }, (_, i) => ({ title: `Film ${i}`, year: 2000 + i, poster: null }))

function seed(over: Partial<Session> = {}) {
  saveSession({
    id: 's1',
    films,
    seed: 7,
    chosen: worstCaseDuels(films.length),
    journal: [],
    phase: 'setup',
    manualOrder: null,
    moves: [],
    ...over,
  })
}

/** Journal de `count` duels où le plus grand indice gagne, pour une partie (seed) donnée. */
function journalOf(n: number, gameSeed: number, count: number): Id[] {
  let g = newGame(n, gameSeed)
  for (let i = 0; i < count; i++) {
    const s = step(g)
    if (s.done) break
    g = answer(g, Math.max(s.pair[0], s.pair[1]))
  }
  return [...g.journal]
}

beforeEach(() => localStorage.clear())

describe('réglage', () => {
  it('annonce jusqu\'à 69 duels, curseur de 5 à 69, avertissements', () => {
    seed()
    render(<App />)
    expect(screen.getByText(/jusqu'à/)).toHaveTextContent("jusqu'à 69 duels")
    const slider = screen.getByLabelText(/Arrêter après/) as HTMLInputElement
    expect(slider.min).toBe('5')
    expect(slider.max).toBe('69')
    expect(slider.value).toBe('69')
    fireEvent.change(slider, { target: { value: '30' } })
    expect(screen.getByRole('note')).toHaveTextContent(/fourchettes de rang/)
    fireEvent.change(slider, { target: { value: '5' } })
    expect(screen.getByRole('alert')).toHaveTextContent(/Minimum atteint/)
    expect(loadSession().session?.chosen).toBe(5)
  })

  it('très petite liste : curseur fixé', () => {
    seed({ films: films.slice(0, 2), chosen: 1 })
    render(<App />)
    expect(screen.getByLabelText(/Arrêter après/)).toBeDisabled()
  })

  it('le réglage du curseur survit à un rafraîchissement', () => {
    seed({ chosen: 12 })
    const { unmount } = render(<App />)
    unmount()
    render(<App />)
    expect((screen.getByLabelText(/Arrêter après/) as HTMLInputElement).value).toBe('12')
  })
})

describe('duels', () => {
  it('clic, flèches, annulation, mesure unique', async () => {
    seed({ phase: 'duels' })
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('button', { name: 'Annuler le dernier choix' })).toBeDisabled()
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    expect(screen.getByText('1 / 69 duels joués')).toBeInTheDocument()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByText('2 / 69 duels joués')).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('3 / 69 duels joués')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Annuler le dernier choix' }))
    expect(screen.getByText('2 / 69 duels joués')).toBeInTheDocument()
    expect(getFirstDuels()).toHaveLength(1)
  })

  it('← choisit le film de gauche, → celui de droite', async () => {
    for (const [key, side] of [['{ArrowLeft}', 0], ['{ArrowRight}', 1]] as const) {
      localStorage.clear()
      seed({ phase: 'duels' })
      const user = userEvent.setup()
      const { unmount } = render(<App />)
      const label = screen.getAllByRole('button', { name: /Film/ })[side].textContent!
      await user.keyboard(key)
      const winner = films[loadSession().session!.journal[0]]
      expect(label).toContain(`${winner.title} (${winner.year})`)
      unmount()
    }
  })

  it('rafraîchissement en plein duel : même duel, mêmes réponses', async () => {
    const journal = journalOf(20, 7, 7)
    seed({ phase: 'duels', journal, chosen: 12 })
    const { unmount } = render(<App />)
    const before = screen.getAllByRole('button', { name: /Film/ }).map((b) => b.textContent)
    expect(screen.getByText('7 / 12 duels joués')).toBeInTheDocument()
    unmount()
    render(<App />)
    expect(screen.getAllByRole('button', { name: /Film/ }).map((b) => b.textContent)).toEqual(before)
    expect(screen.getByText('7 / 12 duels joués')).toBeInTheDocument()
  })

  it('classement provisoire : après une réponse, deux films comparés', async () => {
    seed({ phase: 'duels', journal: journalOf(20, 7, 1) })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByText('Classement provisoire'))
    expect(screen.getAllByRole('listitem').filter((li) => li.className === '' && li.querySelector('.rank'))).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Pas encore comparés (18)' })).toBeInTheDocument()
  })
})

describe('arrêt et reprise', () => {
  it('arrêt à 10 duels : fourchettes, non-comparés, rien à déplacer, export gelé, reprise', async () => {
    seed({ phase: 'duels', journal: journalOf(20, 7, 10) })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByText('Arrêter et voir le classement'))
    expect(screen.getByRole('heading', { name: 'Classement partiel' })).toBeInTheDocument()
    expect(screen.getAllByText(/^\d+–\d+$/).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: /Pas encore comparés/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Déplacer/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Exporter les images' })).toBeDisabled()
    expect(screen.getByRole('note')).toHaveTextContent(/top 10 et le flop 10/)
    await user.click(screen.getByRole('button', { name: 'Reprendre les duels' }))
    expect(screen.getByText('10 / 69 duels joués')).toBeInTheDocument()
  })

  it('au nombre de duels choisi : la vue d\'arrêt s\'affiche d\'elle-même', async () => {
    seed({ phase: 'duels', chosen: 30, journal: journalOf(20, 7, 29) })
    const user = userEvent.setup()
    render(<App />)
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('heading', { name: 'Classement partiel' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reprendre les duels' })).toBeInTheDocument()
  })

  it('rafraîchissement sur le classement : même écran', () => {
    seed({ phase: 'duels', journal: journalOf(20, 7, 10) })
    const first = render(<App />)
    first.unmount()
    seed({ phase: 'ranking', journal: journalOf(20, 7, 10) })
    const { unmount } = render(<App />)
    unmount()
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Classement partiel' })).toBeInTheDocument()
  })

  it('classement complet : déplacer rendu possible, export actif', () => {
    seed({ phase: 'ranking', journal: journalOf(20, 7, 1000), chosen: 69 })
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Classement complet' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Déplacer/ })).toHaveLength(20)
    expect(screen.getByRole('button', { name: 'Exporter les images' })).toBeEnabled()
    expect(getExports()).toHaveLength(0)
  })

  it('2 films : un duel, classement complet, dernier choix annulable', async () => {
    seed({ films: films.slice(0, 2), chosen: 1, phase: 'duels' })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    expect(screen.getByRole('heading', { name: 'Classement complet' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Annuler le dernier choix de duel' }))
    expect(screen.getByText('0 / 1 duels joués')).toBeInTheDocument()
  })

  it('annulation du dernier déplacement', async () => {
    const journal = journalOf(20, 7, 1000)
    const ranked = (() => {
      let g = newGame(20, 7)
      for (const w of journal) g = answer(g, w)
      const s = step(g)
      return s.done ? [...s.ranking] : []
    })()
    const moved = [ranked[1], ranked[0], ...ranked.slice(2)]
    seed({ phase: 'ranking', journal, chosen: 69, manualOrder: moved, moves: [ranked] })
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent(`Film ${ranked[1]}`)
    await user.click(screen.getByText('Annuler le dernier déplacement'))
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent(`Film ${ranked[0]}`)
  })
})

describe('partie enregistrée illisible', () => {
  function expectIgnored() {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Importer mes films' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/n'a pas pu être reprise/)
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  }

  it('JSON illisible', () => {
    localStorage.setItem('rankingSession', '{oops')
    expectIgnored()
  })

  it('journal incohérent', () => {
    seed({ phase: 'duels', journal: [999] })
    expectIgnored()
  })

  it('curseur hors bornes', () => {
    seed({ chosen: 1000 })
    expectIgnored()
  })

  it('ancien format Elo', () => {
    localStorage.setItem(
      'rankingSession',
      JSON.stringify({ id: 'old', films, budget: 67, chosen: 67, duels: [], phase: 'setup', manualOrder: null, moves: [] }),
    )
    expectIgnored()
  })

  it('aucune partie enregistrée : pas de message', () => {
    render(<App />)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('moins de 2 films : message, pas de bouton de classement', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ kind: 'list', films: [{ title: 'Seul', year: 2001, poster: null }] }),
      }),
    )
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText(/Lien de profil/), 'https://letterboxd.com/a/list/b/')
    await user.click(screen.getByRole('button', { name: 'Importer' }))
    expect(await screen.findByText(/au moins 2 films/)).toBeInTheDocument()
    expect(screen.queryByText('Classer ces films')).toBeNull()
    vi.unstubAllGlobals()
  })
})

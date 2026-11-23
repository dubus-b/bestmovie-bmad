import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { getFirstDuels } from './metrics'
import { loadSession, saveSession, type Session } from './session'
import { budgetFor } from './duel'

const films = Array.from({ length: 20 }, (_, i) => ({ title: `Film ${i}`, year: 2000 + i, poster: null }))

function seed(over: Partial<Session> = {}) {
  const budget = budgetFor(films.length)
  saveSession({
    id: 's1',
    films,
    budget,
    chosen: budget,
    duels: [],
    phase: 'setup',
    manualOrder: null,
    moves: [],
    ...over,
  })
}

beforeEach(() => localStorage.clear())

describe('parcours de duels', () => {
  it('annonce le budget et le curseur avertit', async () => {
    seed()
    render(<App />)
    expect(screen.getByText(/environ 67 duels/)).toBeInTheDocument()
    const slider = screen.getByLabelText('Nombre de duels') as HTMLInputElement
    expect(slider.min).toBe('5')
    expect(slider.max).toBe('67')
    const { fireEvent } = await import('@testing-library/react')
    fireEvent.change(slider, { target: { value: '5' } })
    expect(screen.getByText(/environ 5 duels/)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/Minimum atteint/)
  })

  it('très petite liste : curseur fixé', () => {
    seed({ films: films.slice(0, 2), budget: 1, chosen: 1 })
    render(<App />)
    expect(screen.getByLabelText('Nombre de duels')).toBeDisabled()
  })

  it('clic = duel suivant, annulation, mesure unique, rafraîchissement', async () => {
    seed()
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await user.click(screen.getByText('Commencer les duels'))
    expect(screen.getByRole('button', { name: 'Annuler le dernier choix' })).toBeDisabled()
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    expect(screen.getByText('1 / 67 duels joués')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Annuler le dernier choix' }))
    expect(screen.getByText('0 / 67 duels joués')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    expect(getFirstDuels()).toHaveLength(1)
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    expect(getFirstDuels()).toHaveLength(1)

    unmount()
    render(<App />)
    expect(screen.getByText('2 / 67 duels joués')).toBeInTheDocument()
  })

  it('budget épuisé : classement complet, chaque film une fois', async () => {
    seed({ films: films.slice(0, 2), budget: 1, chosen: 1, phase: 'duels' })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    expect(screen.getByRole('heading', { name: 'Classement complet' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('dernier choix annulable depuis le classement', async () => {
    seed({ films: films.slice(0, 2), budget: 1, chosen: 1, phase: 'duels' })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    await user.click(screen.getByRole('button', { name: 'Annuler le dernier choix de duel' }))
    expect(screen.getByText('0 / 1 duels joués')).toBeInTheDocument()
  })

  it('moins de 2 films : message, pas de bouton de classement', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ kind: 'list', films: [{ title: 'Seul', year: 2001, poster: null }] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText(/Lien de profil/), 'https://letterboxd.com/a/list/b/')
    await user.click(screen.getByRole('button', { name: 'Importer' }))
    expect(await screen.findByText(/au moins 2 films/)).toBeInTheDocument()
    expect(screen.queryByText('Classer ces films')).toBeNull()
    vi.unstubAllGlobals()
  })

  it('arrêt anticipé : classement partiel, aucun film perdu', async () => {
    seed({ phase: 'duels' })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: /Film/ })[0])
    await user.click(screen.getByText('Arrêter et voir le classement'))
    expect(screen.getByRole('heading', { name: 'Classement partiel' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(20)
  })

  it('arrêt sans duel : ordre de départ', async () => {
    seed({ phase: 'duels' })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByText('Arrêter et voir le classement'))
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Film 0')
    expect(items[19]).toHaveTextContent('Film 19')
  })

  it('annulation du dernier déplacement', async () => {
    seed({
      phase: 'ranking',
      manualOrder: [1, 0, ...Array.from({ length: 18 }, (_, i) => i + 2)],
      moves: [Array.from({ length: 20 }, (_, i) => i)],
    })
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Film 1')
    await user.click(screen.getByText('Annuler le dernier déplacement'))
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Film 0')
    expect(screen.getByText('Annuler le dernier déplacement')).toBeDisabled()
  })

  it('stockage illisible : retour à l\'import, pas d\'appel réseau', () => {
    localStorage.setItem('rankingSession', '{oops')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Importer mes films' })).toBeInTheDocument()
    expect(loadSession()).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})

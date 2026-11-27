import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { availableYears, filterByYear } from './films'
import { getImportFailures, importFailureCount, recordImportFailure } from './metrics'

const films = [
  { title: 'Heat', year: 1995, poster: null },
  { title: 'Alien', year: 1979, poster: 'http://x/a.jpg' },
  { title: 'Ronin', year: 1998, poster: null },
]

function mockFetch(status: number, body: unknown) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body }))
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('filtre d\'année', () => {
  it('garde uniquement l\'année choisie', () => {
    expect(filterByYear(films, 1995)).toEqual([films[0]])
    expect(filterByYear(films, 2001)).toEqual([])
    expect(filterByYear(films, null)).toHaveLength(3)
    expect(availableYears(films)).toEqual([1998, 1995, 1979])
  })
})

describe('compteur d\'échec', () => {
  it('compte et reste relevable', () => {
    expect(importFailureCount()).toBe(0)
    recordImportFailure('private')
    expect(importFailureCount()).toBe(1)
    expect(getImportFailures()[0].code).toBe('private')
    expect(window.importMetrics?.count()).toBe(1)
  })
})

describe('App', () => {
  it('échec de lien : message, repli CSV, événement enregistré', async () => {
    mockFetch(403, { error: { code: 'private', message: 'Ce profil est privé.' } })
    render(<App />)
    await userEvent.type(screen.getByLabelText(/Lien de profil/), 'https://letterboxd.com/x/')
    await userEvent.click(screen.getByRole('button', { name: 'Importer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce profil est privé.')
    expect(screen.getByRole('alert')).toHaveTextContent('CSV')
    expect(importFailureCount()).toBe(1)
  })

  it('import réussi : pas d\'événement, filtre d\'année pour films vus', async () => {
    mockFetch(200, { kind: 'watched', films })
    render(<App />)
    await userEvent.type(screen.getByLabelText(/Lien de profil/), 'https://letterboxd.com/x/')
    await userEvent.click(screen.getByRole('button', { name: 'Importer' }))
    await userEvent.selectOptions(await screen.findByLabelText('Année de sortie'), '1995')
    expect(screen.getByText(/Heat/)).toBeInTheDocument()
    expect(screen.queryByText(/Alien/)).not.toBeInTheDocument()
    expect(importFailureCount()).toBe(0)
  })

  it('liste : pas de filtre d\'année', async () => {
    mockFetch(200, { kind: 'list', films })
    render(<App />)
    await userEvent.type(screen.getByLabelText(/Lien de profil/), 'https://letterboxd.com/x/list/y/')
    await userEvent.click(screen.getByRole('button', { name: 'Importer' }))
    await waitFor(() => expect(screen.getByText(/Alien/)).toBeInTheDocument())
    expect(screen.queryByLabelText('Année de sortie')).not.toBeInTheDocument()
  })

  it('CSV invalide : message, pas de compteur', async () => {
    mockFetch(400, { error: { code: 'bad_csv', message: 'Fichier invalide.' } })
    render(<App />)
    const file = new File(['x'], 'a.csv', { type: 'text/csv' })
    await userEvent.upload(screen.getByLabelText(/Fichier CSV/), file)
    expect(await screen.findByRole('alert')).toHaveTextContent('Fichier invalide.')
    expect(importFailureCount()).toBe(0)
  })
})

describe('À propos', () => {
  it('mène de l\'accueil à la mention TMDB et revient', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'À propos' }))
    expect(
      screen.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.'),
    ).toBeInTheDocument()
    expect(screen.getByAltText('TMDB')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('heading', { name: 'Importer mes films' })).toBeInTheDocument()
  })
})

describe('À vérifier', () => {
  it('remplace l\'affiche du film par le candidat choisi', async () => {
    const user = userEvent.setup()
    mockFetch(200, {
      kind: 'list',
      films: [
        { title: 'Annette', year: 2020, poster: 'http://x/old.jpg', status: 'a_verifier',
          candidates: [{ id: 6, title: 'Annette', year: 2021, poster: 'http://x/new.jpg' }] },
        { title: 'Heat', year: 1995, poster: 'http://x/heat.jpg', status: 'sur', candidates: [] },
      ],
    })
    render(<App />)
    await user.type(screen.getByLabelText(/Lien de profil/), 'https://letterboxd.com/x/list/y/')
    await user.click(screen.getByRole('button', { name: 'Importer' }))
    expect(await screen.findByRole('heading', { name: 'À vérifier (1)' })).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /Affiche de/ })).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: /Choisir Annette \(2021\)/ }))
    expect(screen.queryByRole('heading', { name: /À vérifier/ })).not.toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByAltText('Affiche de Annette')).toHaveAttribute('src', 'http://x/new.jpg'),
    )
  })
})

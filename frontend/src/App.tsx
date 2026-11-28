import { useState } from 'react'
import { ImportError, importCsv, importUrl } from './api'
import { applyCandidate, availableYears, filterByYear, type Candidate, type Film, type Kind } from './films'
import { recordImportFailure } from './metrics'
import Setup from './Setup'
import Duels from './Duels'
import Ranking from './Ranking'
import About from './About'
import Verify from './Verify'
import { clearSession, loadSession, maxDuels, newSeed, newSessionId, saveSession, type Session } from './session'

// Échecs de lecture du profil ou de la liste : ceux-ci comptent et proposent le CSV.
const READ_FAILURES = new Set(['private', 'not_found', 'unreadable', 'unreachable'])
import './index.css'

export default function App() {
  const [films, setFilms] = useState<Film[] | null>(null)
  const [kind, setKind] = useState<Kind>('watched')
  const [year, setYear] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [urlFailed, setUrlFailed] = useState(false)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [showAbout, setShowAbout] = useState(false)
  const [loaded] = useState(loadSession)
  const [session, setSessionState] = useState<Session | null>(loaded.session)
  const [discarded, setDiscarded] = useState(loaded.discarded)

  function setSession(next: Session | null) {
    if (next) saveSession(next)
    else clearSession()
    setSessionState(next)
  }

  function startRanking(list: Film[]) {
    setSession({
      id: newSessionId(),
      films: list,
      seed: newSeed(),
      chosen: maxDuels({ films: list }),
      journal: [],
      phase: 'setup',
      manualOrder: null,
      moves: [],
      importedAt: Date.now(),
    })
  }

  async function run(task: () => ReturnType<typeof importCsv>, isUrl: boolean) {
    setBusy(true)
    setError(null)
    setDiscarded(false)
    setUrlFailed(false)
    try {
      const result = await task()
      setSession(null)
      setFilms(result.films)
      setKind(result.kind)
      setYear(null)
    } catch (e) {
      const err = e instanceof ImportError ? e : new ImportError('server', 'Import impossible.')
      setError(err.message)
      setFilms(null)
      if (isUrl && READ_FAILURES.has(err.code)) {
        recordImportFailure(err.code)
        setUrlFailed(true)
      }
    } finally {
      setBusy(false)
    }
  }

  function choose(film: Film, candidate: Candidate) {
    setFilms((all) => (all ? all.map((f) => (f === film ? applyCandidate(f, candidate) : f)) : all))
  }

  const aboutLink = (
    <footer className="site-footer">
      <button className="ghost" onClick={() => setShowAbout(true)}>À propos</button>
    </footer>
  )

  const shown = films ? (kind === 'watched' ? filterByYear(films, year) : films) : []

  if (showAbout) return <About onBack={() => setShowAbout(false)} />

  if (session) {
    return (
      <main>
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🎬</span>
            <h1>Classer mes films</h1>
          </div>
        </header>
        {session.phase === 'setup' && (
          <Setup
            session={session}
            onChoose={(chosen) => setSession({ ...session, chosen })}
            onStart={() => setSession({ ...session, phase: 'duels' })}
            onCancel={() => setSession(null)}
          />
        )}
        {session.phase === 'duels' && <Duels session={session} onChange={setSession} />}
        {session.phase === 'ranking' && (
          <Ranking session={session} onChange={setSession} onRestart={() => setSession(null)} />
        )}
        {aboutLink}
      </main>
    )
  }

  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">🎬</span>
          <h1>Importer mes films</h1>
        </div>
      </header>
      <section className="import-grid">
        <div className="card">
        <label>
          Fichier CSV Letterboxd
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void run(() => importCsv(file), false)
              e.target.value = ''
            }}
          />
        </label>
        <p className="hint">Export depuis Letterboxd : Réglages → Import &amp; Export.</p>
        </div>
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault()
            void run(() => importUrl(url.trim()), true)
          }}
        >
          <label>
            Lien de profil ou de liste Letterboxd
            <input
              type="url"
              value={url}
              placeholder="https://letterboxd.com/..."
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>
          <button type="submit" className="primary" disabled={busy || !url.trim()}>
            Importer
          </button>
        </form>
      </section>
      {discarded && (
        <p role="status" className="hint">
          Ta partie enregistrée n'a pas pu être reprise. Tu peux en commencer une nouvelle.
        </p>
      )}
      {busy && <p className="status">Import en cours…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
          {urlFailed && ' Tu peux importer ton export CSV Letterboxd à la place avec le champ ci-dessus.'}
        </p>
      )}
      {films && (
        <section>
          <div className="section-head">
            <h2>
              {kind === 'list' ? 'Liste' : 'Films vus'} ({shown.length})
            </h2>
            {shown.length >= 2 && (
              <button className="primary" onClick={() => startRanking(shown)}>
                Classer ces films
              </button>
            )}
          </div>
          {kind === 'watched' && (
            <label>
              Année de sortie
              <select
                value={year ?? ''}
                onChange={(e) => setYear(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">Toutes</option>
                {availableYears(films).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Verify films={shown} onChoose={choose} />
          {shown.length < 2 && (
            <p>Il faut au moins 2 films pour lancer un classement.</p>
          )}
          {shown.length === 0 ? (
            <p>Aucun film pour cette année.</p>
          ) : (
            <ul className="grid">
              {shown.map((f, i) => (
                <li key={`${f.title}-${f.year}-${i}`}>
                  {f.poster ? (
                    <img className="poster-img" src={f.poster} alt={`Affiche de ${f.title}`} loading="lazy" />
                  ) : (
                    <div className="no-poster" role="img" aria-label={`Affiche par défaut de ${f.title}`}>
                      🎬
                    </div>
                  )}
                  <span>
                    {f.title} {f.year ? `(${f.year})` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {aboutLink}
    </main>
  )
}

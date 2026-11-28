import { useEffect } from 'react'
import { recordFirstDuel } from './metrics'
import Poster from './Poster'
import Provisional from './Provisional'
import { answer, gameOf, step, undo } from './ranking/mergeSort'
import { provisoire } from './ranking/provisional'
import type { Session } from './session'

export default function Duels({
  session,
  onChange,
}: {
  session: Session
  onChange: (s: Session) => void
}) {
  const { films, journal, chosen, seed } = session
  const game = gameOf(films.length, seed, journal)
  const current = step(game)
  const pair = !current.done && journal.length < chosen ? current.pair : null

  useEffect(() => {
    if (session.phase === 'duels' && !pair) onChange({ ...session, phase: 'ranking' })
  })

  function choose(winner: number) {
    if (!pair) return
    const next = answer(game, winner)
    if (next.journal.length === 1) recordFirstDuel(session.id)
    const finished = step(next).done || next.journal.length >= chosen
    onChange({ ...session, journal: [...next.journal], phase: finished ? 'ranking' : 'duels' })
  }

  function undoLast() {
    onChange({ ...session, journal: [...undo(game).journal] })
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!pair || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowLeft') choose(pair[0])
      else if (e.key === 'ArrowRight') choose(pair[1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!pair) return null
  const [a, b] = pair
  return (
    <section>
      <h2>Duel {journal.length + 1} sur {chosen}</h2>
      <progress value={journal.length} max={chosen} aria-label="Progression" />
      <p className="status">
        {journal.length} / {chosen} duels joués
      </p>
      <div className="duel">
        {[a, b].map((w, i) => (
          <button
            key={w}
            className="duel-card"
            onClick={() => choose(w)}
            aria-keyshortcuts={i === 0 ? 'ArrowLeft' : 'ArrowRight'}
          >
            <Poster film={films[w]} />
            <span>
              {films[w].title} {films[w].year ? `(${films[w].year})` : ''}
            </span>
          </button>
        ))}
      </div>
      <p className="hint">Astuce : les flèches ← et → choisissent le film de gauche ou de droite.</p>
      <div className="actions">
        <button className="ghost" onClick={undoLast} disabled={journal.length === 0}>
          Annuler le dernier choix
        </button>
        <span className="spacer" />
        <button onClick={() => onChange({ ...session, phase: 'ranking' })}>Arrêter et voir le classement</button>
      </div>
      <details className="card">
        <summary>Classement provisoire</summary>
        <Provisional films={films} provisoire={provisoire(game)} />
      </details>
    </section>
  )
}

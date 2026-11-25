import { useEffect } from 'react'
import { nextPair } from './duel'
import { recordFirstDuel } from './metrics'
import Poster from './Poster'
import type { Session } from './session'

export default function Duels({
  session,
  onChange,
}: {
  session: Session
  onChange: (s: Session) => void
}) {
  const { films, duels, chosen } = session
  const pair = nextPair({ count: films.length, chosen, duels })

  useEffect(() => {
    if (session.phase === 'duels' && !pair) onChange({ ...session, phase: 'ranking' })
  })

  function choose(winner: number) {
    const next = [...duels, { a: pair![0], b: pair![1], winner }]
    if (next.length === 1) recordFirstDuel(session.id)
    onChange({ ...session, duels: next, phase: next.length >= chosen ? 'ranking' : 'duels' })
  }

  function undo() {
    onChange({ ...session, duels: duels.slice(0, -1) })
  }

  if (!pair) return null
  const [a, b] = pair
  return (
    <section>
      <h2>Duel {duels.length + 1} sur {chosen}</h2>
      <progress value={duels.length} max={chosen} aria-label="Progression" />
      <p className="status">
        {duels.length} / {chosen} duels joués
      </p>
      <div className="duel">
        {[a, b].map((w) => (
          <button key={w} className="duel-card" onClick={() => choose(w)}>
            <Poster film={films[w]} />
            <span>
              {films[w].title} {films[w].year ? `(${films[w].year})` : ''}
            </span>
          </button>
        ))}
      </div>
      <div className="actions">
        <button className="ghost" onClick={undo} disabled={duels.length === 0}>
          Annuler le dernier choix
        </button>
        <span className="spacer" />
        <button onClick={() => onChange({ ...session, phase: 'ranking' })}>Arrêter et voir le classement</button>
      </div>
    </section>
  )
}

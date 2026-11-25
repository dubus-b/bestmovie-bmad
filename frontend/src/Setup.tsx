import { useState } from 'react'
import { minBudget } from './duel'
import type { Session } from './session'

export default function Setup({
  session,
  onStart,
  onCancel,
}: {
  session: Session
  onStart: (chosen: number) => void
  onCancel: () => void
}) {
  const { budget } = session
  const min = minBudget(budget)
  const [n, setN] = useState(Math.min(Math.max(session.chosen, min), budget))
  return (
    <section className="card">
      <h2>Classer {session.films.length} films</h2>
      <p>
        Prévois <strong>environ {n} duels</strong>.
      </p>
      <label>
        Nombre de duels
        <input
          type="range"
          min={min}
          max={budget}
          value={n}
          disabled={min === budget}
          onChange={(e) => setN(Number(e.target.value))}
        />
      </label>
      {n < budget && (
        <p role="note">Moins de duels donne un classement moins précis.</p>
      )}
      {n === min && min < budget && (
        <p role="alert" className="error">
          Minimum atteint : avec seulement {min} duels, le classement sera très peu précis.
        </p>
      )}
      <div className="actions">
        <button className="primary" onClick={() => onStart(n)}>Commencer les duels</button>
        <button className="ghost" onClick={onCancel}>Retour à l'import</button>
      </div>
    </section>
  )
}

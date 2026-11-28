import { minBudget } from './ranking/budget'
import { maxDuels, type Session } from './session'

export default function Setup({
  session,
  onChoose,
  onStart,
  onCancel,
}: {
  session: Session
  onChoose: (chosen: number) => void
  onStart: () => void
  onCancel: () => void
}) {
  const max = maxDuels(session)
  const min = minBudget(max)
  const n = Math.min(Math.max(session.chosen, min), max)
  return (
    <section className="card">
      <h2>Classer {session.films.length} films</h2>
      <p>
        Prévois jusqu'à <strong>{max} duels</strong>.
      </p>
      <label>
        Arrêter après {n} duels
        <input
          type="range"
          min={min}
          max={max}
          value={n}
          disabled={min === max}
          aria-label="Arrêter après (nombre de duels)"
          onChange={(e) => onChoose(Number(e.target.value))}
        />
      </label>
      {n < max && (
        <p role="note">Moins de duels donne des fourchettes de rang et des films jamais comparés.</p>
      )}
      {n === min && min < max && (
        <p role="alert" className="error">
          Minimum atteint : avec seulement {min} duels, très peu de films seront départagés.
        </p>
      )}
      <div className="actions">
        <button className="primary" onClick={onStart}>Commencer les duels</button>
        <button className="ghost" onClick={onCancel}>Retour à l'import</button>
      </div>
    </section>
  )
}

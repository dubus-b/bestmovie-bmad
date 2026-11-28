import type { Film } from './films'
import type { Provisoire } from './ranking/provisional'

function rang(min: number, max: number): string {
  return min === max ? `${min}` : `${min}–${max}`
}

/** Rang ou fourchette de rangs de chaque film comparé, et films jamais comparés. */
export default function Provisional({ films, provisoire }: { films: Film[]; provisoire: Provisoire }) {
  const name = (id: number) => `${films[id].title}${films[id].year ? ` (${films[id].year})` : ''}`
  return (
    <div className="provisional">
      {provisoire.lignes.length === 0 ? (
        <p className="hint">Aucun film comparé pour l'instant.</p>
      ) : (
        <ol className="provisional-list">
          {provisoire.lignes.map((l) => (
            <li key={l.id}>
              <span className="rank">{rang(l.min, l.max)}</span> {name(l.id)}
            </li>
          ))}
        </ol>
      )}
      {provisoire.nonComparés.length > 0 && (
        <>
          <h3>Pas encore comparés ({provisoire.nonComparés.length})</h3>
          <ul className="provisional-rest">
            {provisoire.nonComparés.map((id) => (
              <li key={id}>{name(id)}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

import type { Candidate, Film } from './films'

/** Films dont la fiche TMDB est douteuse : la personne choisit la bonne parmi les candidats. */
export default function Verify({
  films,
  onChoose,
}: {
  films: Film[]
  onChoose: (film: Film, candidate: Candidate) => void
}) {
  const doubtful = films.filter((f) => f.status === 'a_verifier' && (f.candidates?.length ?? 0) > 0)
  if (doubtful.length === 0) return null
  return (
    <section className="card verify" aria-label="Films à vérifier">
      <h2>À vérifier ({doubtful.length})</h2>
      <p className="hint">
        Plusieurs fiches TMDB correspondent. Choisis la bonne pour avoir la bonne affiche, ou laisse tel quel.
      </p>
      {doubtful.map((film, i) => (
        <div key={`${film.title}-${film.year}-${i}`} className="verify-film">
          <strong>
            {film.title} {film.year ? `(${film.year})` : ''}
          </strong>
          <ul className="candidates">
            {film.candidates!.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className="candidate"
                  onClick={() => onChoose(film, c)}
                  aria-label={`Choisir ${c.title}${c.year ? ` (${c.year})` : ''} pour ${film.title}`}
                >
                  {c.poster ? (
                    <img className="poster-img" src={c.poster} alt="" loading="lazy" />
                  ) : (
                    <span className="no-poster" aria-hidden="true">🎬</span>
                  )}
                  <span>
                    {c.title} {c.year ? `(${c.year})` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

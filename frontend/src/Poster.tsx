import type { Film } from './films'

export default function Poster({ film }: { film: Film }) {
  return film.poster ? (
    <img className="poster-img" src={film.poster} alt={`Affiche de ${film.title}`} loading="lazy" />
  ) : (
    <div className="no-poster" role="img" aria-label={`Affiche par défaut de ${film.title}`}>
      🎬
    </div>
  )
}

export default function About({ onBack }: { onBack: () => void }) {
  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">🎬</span>
          <h1>À propos</h1>
        </div>
      </header>
      <section className="card">
        <h2>Données des films</h2>
        <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer noopener" aria-label="The Movie Database (TMDB)">
          <img className="tmdb-logo" src="/tmdb-logo.svg" alt="TMDB" height={22} />
        </a>
        <p lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        <p className="hint">Les affiches viennent de TMDB. Les listes viennent de pages publiques Letterboxd, lues sans rien y écrire.</p>
        <div className="actions">
          <button className="ghost" onClick={onBack}>Retour</button>
        </div>
      </section>
    </main>
  )
}

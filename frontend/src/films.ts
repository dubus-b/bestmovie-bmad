export interface Candidate {
  id: number
  title: string
  year: number | null
  poster: string | null
}

export type MatchStatus = 'sur' | 'a_verifier' | 'introuvable'

export interface Film {
  title: string
  year: number | null
  poster: string | null
  status?: MatchStatus
  candidates?: Candidate[]
}

/** Remplace l'affiche et l'année d'un film par ceux du candidat choisi ; le film devient sûr. */
export function applyCandidate(film: Film, candidate: Candidate): Film {
  return { ...film, year: candidate.year ?? film.year, poster: candidate.poster, status: 'sur', candidates: [] }
}

export type Kind = 'watched' | 'list'

export function filterByYear(films: Film[], year: number | null): Film[] {
  return year === null ? films : films.filter((f) => f.year === year)
}

export function availableYears(films: Film[]): number[] {
  return [...new Set(films.map((f) => f.year).filter((y): y is number => y !== null))].sort(
    (a, b) => b - a,
  )
}

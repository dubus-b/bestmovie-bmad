export interface Film {
  title: string
  year: number | null
  poster: string | null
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

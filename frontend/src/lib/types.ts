export interface Entry {
  key: string
  name: string
  year: number | null
  rating: number | null
  rewatch: boolean
  date: string
}

export interface Review extends Entry {
  text: string
}

export interface LetterboxdExport {
  diary: Entry[]
  reviews: Review[]
  ratings: Entry[]
  watched: Entry[]
  watchlist: Entry[]
}

export interface Film {
  tmdbId: number
  title: string
  releaseYear: number | null
  runtime: number | null
  genres: string[]
  countries: string[]
  language: string | null
  directors: string[]
  cast: string[]
  writers: string[]
  composers: string[]
  cinematographers: string[]
  editors: string[]
  studios: string[]
  voteAverage: number
  voteCount: number
  popularity: number
  posterPath: string | null
}

export type FilmMap = Map<string, Film>

export const filmKey = (name: string, year: number | null) => `${name}|${year ?? ''}`

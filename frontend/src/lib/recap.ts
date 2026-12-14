import { filmStats } from './enrich'
import { bestAndWorst, plotTwists, type Scores } from './judge'
import { diaryFor, diaryYears, filmsFor, reviewsFor, viewingStats } from './stats'
import { archetype, signaturePhrases, stylometry } from './text'
import type { FilmMap, LetterboxdExport, Review } from './types'

export function buildRecap(data: LetterboxdExport, year: number, films: FilmMap, reviews: Review[], scores: Scores) {
  const viewing = viewingStats(data, year)
  const film = filmStats(data, year, films)
  const diary = diaryFor(data, year)
  const watched = filmsFor(data, year)
  const style = stylometry(reviews)
  const names = [...watched.map((e) => e.name), ...film.directors.mostWatched.map((d) => d.name)]
  const previous = diaryYears(data).some((y) => y.year === year - 1)
    ? { viewing: viewingStats(data, year - 1), film: filmStats(data, year - 1, films), reviews: reviewsFor(data, year - 1).length }
    : null

  return {
    year,
    diary,
    watched,
    films,
    reviews,
    scores,
    viewing,
    film,
    style,
    archetype: archetype(style, viewing.meanRating, film.contrarianDelta, [...scores.values()]),
    phrases: signaturePhrases(reviews, names),
    ranking: bestAndWorst(reviews, watched, scores),
    twists: plotTwists(reviews, scores),
    previous,
  }
}

export type Recap = ReturnType<typeof buildRecap>

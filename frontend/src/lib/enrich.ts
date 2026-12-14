import { ALL_TIME, diaryFor, filmsFor, mean, median } from './stats'
import type { Entry, Film, FilmMap, LetterboxdExport } from './types'

export const MIN_VOTES = 50

export interface Ranked {
  name: string
  count: number
  avgRating: number | null
}

export interface Take {
  name: string
  year: number | null
  key: string
  rating: number
  average: number
  delta: number
}

function rank(films: { film: Film; rating: number | undefined }[], pick: (f: Film) => string[]) {
  const groups = new Map<string, { count: number; ratings: number[] }>()
  for (const { film, rating } of films) {
    for (const name of new Set(pick(film))) {
      const group = groups.get(name) ?? { count: 0, ratings: [] }
      group.count++
      if (rating !== undefined) group.ratings.push(rating)
      groups.set(name, group)
    }
  }
  const all: Ranked[] = [...groups].map(([name, g]) => ({ name, count: g.count, avgRating: mean(g.ratings) }))
  const byCount = (a: Ranked, b: Ranked) => b.count - a.count || (b.avgRating ?? 0) - (a.avgRating ?? 0)
  return {
    all,
    mostWatched: [...all].sort(byCount).slice(0, 10),
    highestRated: all
      .filter((r) => r.count >= 2 && r.avgRating !== null)
      .sort((a, b) => b.avgRating! - a.avgRating! || b.count - a.count)
      .slice(0, 10),
  }
}

export function filmStats(data: LetterboxdExport, year: number, films: FilmMap) {
  const diary = diaryFor(data, year)
  const unique = filmsFor(data, year)
  const matched = unique.flatMap((entry) => {
    const film = films.get(entry.key)
    return film ? [{ entry, film, rating: entry.rating ?? undefined }] : []
  })

  const watches = year === ALL_TIME ? [...unique, ...diary.filter((e) => e.rewatch)] : diary
  const minutes = watches.reduce((sum, e) => sum + (films.get(e.key)?.runtime ?? 0), 0)

  const takes: Take[] = matched.flatMap(({ entry, film, rating }) => {
    if (rating === undefined || film.voteCount < MIN_VOTES) return []
    const average = film.voteAverage / 2
    return [{ name: entry.name, year: entry.year, key: entry.key, rating, average, delta: rating - average }]
  })
  const byDelta = [...takes].sort((a, b) => b.delta - a.delta)

  const decades = new Map<number, number>()
  for (const { entry, film } of matched) {
    const released = film.releaseYear ?? entry.year
    if (!released) continue
    const decade = Math.floor(released / 10) * 10
    decades.set(decade, (decades.get(decade) ?? 0) + 1)
  }

  return {
    matched: matched.length,
    total: unique.length,
    minutes,
    hours: Math.round(minutes / 6) / 10,
    medianReleaseYear: median(unique.flatMap((e) => (e.year ? [e.year] : []))),
    decades: [...decades].sort(([a], [b]) => a - b),
    genres: rank(matched, (f) => f.genres),
    countries: rank(matched, (f) => f.countries),
    languages: rank(matched, (f) => (f.language ? [f.language] : [])),
    directors: rank(matched, (f) => f.directors),
    cast: rank(matched, (f) => f.cast),
    writers: rank(matched, (f) => f.writers),
    composers: rank(matched, (f) => f.composers),
    cinematographers: rank(matched, (f) => f.cinematographers),
    editors: rank(matched, (f) => f.editors),
    studios: rank(matched, (f) => f.studios),
    contrarianDelta: mean(takes.map((t) => t.delta)),
    highs: byDelta.filter((t) => t.delta > 0).slice(0, 5),
    lows: byDelta.filter((t) => t.delta < 0).reverse().slice(0, 5),
  }
}

export type FilmStats = ReturnType<typeof filmStats>

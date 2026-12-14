import { ALL_TIME, filmsFor, mean } from './stats'
import type { LetterboxdExport } from './types'

export const MIN_SHARED = 5

function library(data: LetterboxdExport) {
  const films = filmsFor(data, ALL_TIME)
  return {
    watched: new Map(films.map((e) => [e.key, e])),
    ratings: new Map(films.flatMap((e) => (e.rating === null ? [] : [[e.key, e.rating] as const]))),
  }
}

export function compare(mine: LetterboxdExport, theirs: LetterboxdExport) {
  const a = library(mine)
  const b = library(theirs)
  const shared = [...a.watched.values()].filter((e) => b.watched.has(e.key))
  const coRated = shared.flatMap((e) => {
    const you = a.ratings.get(e.key)
    const friend = b.ratings.get(e.key)
    return you === undefined || friend === undefined ? [] : [{ key: e.key, name: e.name, year: e.year, you, friend }]
  })
  const gap = (x: (typeof coRated)[number]) => Math.abs(x.you - x.friend)

  return {
    shared: shared.length,
    coRated: coRated.length,
    yourFilms: a.watched.size,
    theirFilms: b.watched.size,
    match: coRated.length >= MIN_SHARED ? Math.round((1 - mean(coRated.map(gap))! / 4.5) * 100) : null,
    clashes: coRated.filter((x) => gap(x) >= 1).sort((x, y) => gap(y) - gap(x)).slice(0, 5),
    bothLoved: coRated.filter((x) => x.you >= 4 && x.friend >= 4).sort((x, y) => y.you + y.friend - x.you - x.friend).slice(0, 5),
  }
}

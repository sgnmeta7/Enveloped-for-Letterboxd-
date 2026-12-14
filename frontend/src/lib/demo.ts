import { filmKey, type Film, type FilmMap, type LetterboxdExport, type Review } from './types'

const TITLES = [
  'The Glass Orchard', 'Night Ferry', 'Paper Satellites', 'A Quiet Invoice', 'Salt Road Hotel', 'Marigold Protocol',
  'The Last Projectionist', 'Cold Harbour Summer', 'Static Bloom', 'Ten Thousand Stairs', 'Velvet Alibi', 'Low Tide Saints',
  'The Cartographer’s Wife', 'Neon Parish', 'Understudy', 'Winter Arithmetic', 'Moth Season', 'The Ninth Floor',
  'Borrowed Thunder', 'Sunday Machines', 'Copper Lake', 'An Honest Thief', 'Signal Hill', 'The Long Intermission',
  'Feral Choir', 'Harbour of Small Lights', 'Second Skin Motel', 'The Beekeeper’s Alibi', 'Gravel & Honey', 'Exit Interview',
]
const DIRECTORS = ['Mira Okafor', 'Jonas Vell', 'Priya Raman', 'Teo Marchetti', 'Ana Ilić', 'Sam Whitlock']
const ACTORS = ['Lena Brandt', 'Kofi Mensah', 'Ruth Calder', 'Idris Bello', 'June Park', 'Marco Sala', 'Nia Forsythe', 'Elliot Crane']
const GENRES = ['Drama', 'Thriller', 'Comedy', 'Science Fiction', 'Horror', 'Romance', 'Mystery']
const PLACES: [string, string][] = [['US', 'en'], ['GB', 'en'], ['FR', 'fr'], ['JP', 'ja'], ['IN', 'hi'], ['KR', 'ko'], ['BR', 'pt'], ['SE', 'sv']]
const TEXTS = [
  'need a cigarette after that ending',
  'the third act completely lost me tbh',
  'i am crying. genuinely the funniest thriller of the year',
  'Gorgeous cinematography and career-best acting, yet completely hollow.',
  'i hated every second of this masterpiece',
  'so good i forgot to eat my popcorn',
  'the third act is a mess but i need a cigarette',
  'A tender, patient film that earns every one of its tears.',
  'felt like a three hour wikipedia summary',
  'no notes. perfect. rewiring my brain',
  'mid.',
  'the sound design deserves its own award',
]

export function demoData(year: number): { data: LetterboxdExport; films: FilmMap } {
  let seed = 7
  const random = (n: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % n
  }
  const films: FilmMap = new Map()
  const info = TITLES.map((name, i) => {
    const released = year - random(30)
    const [country, language] = PLACES[random(PLACES.length)]
    const film: Film = {
      tmdbId: i + 1,
      title: name,
      releaseYear: released,
      runtime: 85 + random(70),
      genres: [...new Set([GENRES[random(GENRES.length)], GENRES[random(3)]])],
      countries: [country],
      language,
      directors: [DIRECTORS[random(DIRECTORS.length)]],
      cast: [...new Set([ACTORS[random(8)], ACTORS[random(8)], ACTORS[random(4)]])],
      writers: [DIRECTORS[random(DIRECTORS.length)]],
      composers: [`${ACTORS[random(3)]} Trio`],
      cinematographers: [['R. Sato', 'M. Duval', 'K. Anand'][random(3)]],
      editors: [['P. Novak', 'L. Obi'][random(2)]],
      studios: [['Lantern Pictures', 'Northlight', 'Fig Tree Films'][random(3)]],
      voteAverage: 5 + random(36) / 10,
      voteCount: 100 + random(5000),
      popularity: random(100),
      posterPath: null,
    }
    const key = filmKey(name, released)
    films.set(key, film)
    return { key, name, year: released }
  })

  const data: LetterboxdExport = { diary: [], reviews: [], ratings: [], watched: [], watchlist: [] }
  for (const [offset, logs] of [[1, 46], [0, 88]]) {
    for (let i = 0; i < logs; i++) {
      const film = info[random(info.length)]
      const date = new Date(Date.UTC(year - offset, 0, 1 + random(345))).toISOString().slice(0, 10)
      const entry = { ...film, date, rating: (2 + random(9)) / 2, rewatch: random(10) === 0 }
      data.diary.push(entry)
      data.ratings.push(entry)
      if (random(5) < 3) data.reviews.push({ ...entry, text: TEXTS[random(TEXTS.length)] } satisfies Review)
    }
  }
  data.watched = info.map((film) => ({ ...film, date: `${year}-01-01`, rating: null, rewatch: false }))
  return { data, films }
}

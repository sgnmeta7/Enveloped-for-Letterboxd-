import { filmKey, type Entry, type Film, type FilmMap } from './types'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')
const BATCH = 50

export async function lookupFilms(
  entries: Entry[],
  onProgress: (done: number, total: number) => void,
): Promise<{ films: FilmMap; problem: string | null }> {
  const wanted = [...new Map(entries.map((e) => [filmKey(e.name, e.year), e])).values()]
  const films: FilmMap = new Map()
  let problem: string | null = null

  for (let start = 0; start < wanted.length; start += BATCH) {
    const batch = wanted.slice(start, start + BATCH)
    try {
      const response = await fetch(`${API_URL}/api/films`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ films: batch.map((e) => ({ name: e.name, year: e.year })) }),
        signal: AbortSignal.timeout(90_000),
      })
      if (!response.ok) {
        problem = response.status === 429 ? 'The film lookup is busy.' : 'The film lookup is unavailable.'
        break
      }
      const body = (await response.json()) as { results: (Film | null)[]; failed: number }
      body.results.forEach((film, i) => film && films.set(batch[i].key, film))
      if (body.failed) problem = 'Some film details could not be fetched.'
    } catch {
      problem = 'The film lookup could not be reached.'
      break
    }
    onProgress(Math.min(start + BATCH, wanted.length), wanted.length)
  }
  return { films, problem }
}

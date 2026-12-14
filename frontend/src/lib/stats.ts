import type { Entry, LetterboxdExport, Review } from './types'

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAY_MS = 86_400_000

export const ALL_TIME = 0

export const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS
export const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null)

export function median(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function diaryYears(data: LetterboxdExport): { year: number; logs: number }[] {
  const counts = new Map<number, number>()
  for (const e of data.diary) {
    const year = Number(e.date.slice(0, 4))
    counts.set(year, (counts.get(year) ?? 0) + 1)
  }
  return [...counts].map(([year, logs]) => ({ year, logs })).sort((a, b) => b.year - a.year)
}

const inYear = <T extends Entry>(items: T[], year: number) =>
  year === ALL_TIME ? [...items] : items.filter((e) => e.date.startsWith(`${year}-`))

export const diaryFor = (data: LetterboxdExport, year: number) =>
  inYear(data.diary, year).sort((a, b) => a.date.localeCompare(b.date))

export function reviewsFor(data: LetterboxdExport, year: number): Review[] {
  const latest = new Map<string, Review>()
  for (const r of inYear(data.reviews, year).sort((a, b) => a.date.localeCompare(b.date))) latest.set(r.key, r)
  return [...latest.values()]
}

export function filmsFor(data: LetterboxdExport, year: number): Entry[] {
  const byKey = new Map<string, Entry>()
  if (year === ALL_TIME) for (const e of [...data.watched, ...data.ratings]) byKey.set(e.key, { ...e, rewatch: false })
  const ratings = new Map<string, number>()
  for (const e of diaryFor(data, year)) {
    byKey.set(e.key, e)
    if (e.rating !== null) ratings.set(e.key, e.rating)
  }
  if (year === ALL_TIME) for (const e of data.ratings) if (e.rating !== null) ratings.set(e.key, e.rating)
  return [...byKey.values()].map((e) => ({ ...e, rating: ratings.get(e.key) ?? null }))
}

export function longestStreak(dates: string[]): number {
  const days = [...new Set(dates.map(dayNumber))].sort((a, b) => a - b)
  let best = 0
  let run = 0
  days.forEach((day, i) => {
    run = i && day - days[i - 1] === 1 ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

export interface Milestone {
  label: string
  entry: Entry
}

function milestones(diary: Entry[]): Milestone[] {
  if (!diary.length) return []
  const list: Milestone[] = [{ label: 'First film', entry: diary[0] }]
  for (let n = 50; n <= diary.length; n += 50) list.push({ label: `${n}th film`, entry: diary[n - 1] })
  if (diary.length > 1 && diary.length % 50 !== 0) list.push({ label: 'Last film', entry: diary[diary.length - 1] })
  return list
}

export function filmRatings(diary: Entry[]): Map<string, number> {
  const ratings = new Map<string, number>()
  for (const e of diary) if (e.rating !== null) ratings.set(e.key, e.rating)
  return ratings
}

export function viewingStats(data: LetterboxdExport, year: number) {
  const diary = diaryFor(data, year)
  const months = Array<number>(12).fill(0)
  const weeks = Array<number>(53).fill(0)
  const calendar = new Map<string, Entry[]>()

  for (const e of diary) {
    const date = new Date(`${e.date}T00:00:00Z`)
    months[date.getUTCMonth()]++
    weeks[Math.floor((dayNumber(e.date) - dayNumber(`${e.date.slice(0, 4)}-01-01`)) / 7)]++
    calendar.set(e.date, [...(calendar.get(e.date) ?? []), e])
  }

  const films = filmsFor(data, year)
  const ratings = films.flatMap((e) => (e.rating === null ? [] : [e.rating]))
  const histogram = Array<number>(10).fill(0)
  for (const r of ratings) histogram[Math.round(r * 2) - 1]++

  const rewatches = diary.filter((e) => e.rewatch).length
  const peak = (counts: number[]) => counts.indexOf(Math.max(...counts))

  return {
    year,
    totalLogs: diary.length,
    uniqueFilms: films.length,
    rewatches,
    rewatchPercent: diary.length ? Math.round((rewatches / diary.length) * 100) : 0,
    reviewCount: reviewsFor(data, year).length,
    longestStreak: longestStreak(diary.map((e) => e.date)),
    peakMonth: { month: MONTHS[peak(months)], count: Math.max(...months) },
    months,
    weeks,
    calendar,
    histogram,
    meanRating: mean(ratings),
    milestones: milestones(diary),
  }
}

export type ViewingStats = ReturnType<typeof viewingStats>
